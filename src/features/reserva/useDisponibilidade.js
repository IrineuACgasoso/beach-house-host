import { useEffect, useState } from 'react';
import { buscarDatasReservadas } from './disponibilidadeService';

/** Noites ocupadas da agenda. Em caso de erro, `erro` fica true: nunca tratamos a agenda como livre. */
export function useDisponibilidade() {
  const [datasReservadas, setDatasReservadas] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState(false);
  // Incrementar a versão dispara uma nova consulta à agenda.
  const [versao, setVersao] = useState(0);

  useEffect(() => {
    let ativo = true;
    buscarDatasReservadas()
      .then((datas) => {
        if (!ativo) return;
        setDatasReservadas(datas);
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

  return { datasReservadas, carregando, erro, recarregar };
}
