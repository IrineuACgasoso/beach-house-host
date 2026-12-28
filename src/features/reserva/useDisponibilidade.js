import { useEffect, useState } from 'react';
import { buscarDisponibilidade } from './disponibilidadeService';
import { CASA } from '../../../shared/casa.js';

/**
 * Noites ocupadas da agenda e preços em vigor (`casa` fica null até chegarem: melhor não mostrar
 * preço do que mostrar um antigo). Em caso de erro, `erro` fica true: nunca tratamos
 * a agenda como livre.
 */
export function useDisponibilidade() {
  const [datasReservadas, setDatasReservadas] = useState([]);
  const [casa, setCasa] = useState(null);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState(false);
  // Incrementar a versão dispara uma nova consulta à agenda.
  const [versao, setVersao] = useState(0);

  useEffect(() => {
    let ativo = true;
    buscarDisponibilidade()
      .then(({ datasOcupadas, casa: emVigor }) => {
        if (!ativo) return;
        setDatasReservadas(datasOcupadas);
        setCasa({ ...CASA, ...emVigor });
        setErro(false);
      })
      .catch((err) => {
        console.error('Erro ao sincronizar calendário', err);
        if (ativo) setErro(true);
      })
      .finally(() => {
        if (ativo) setCarregando(false);
      });
    return () => {
      ativo = false;
    };
  }, [versao]);

  const recarregar = () => {
    setCarregando(true);
    setErro(false);
    setVersao((v) => v + 1);
  };

  const atualizarPrecos = (emVigor) => setCasa({ ...CASA, ...emVigor });

  return { casa, atualizarPrecos, datasReservadas, carregando, erro, recarregar };
}
