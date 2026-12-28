// src/components/Reserva/ReservaProvider.jsx
import { useMemo, useState } from 'react';
import { ReservaContext } from './ReservaContext';
import { dataParaIso } from '../../../shared/datas.js';
import { calcularOrcamento } from '../../../shared/precos.js';

const HOSPEDES_INICIAIS = { adultos: 2, criancas: 0, bebes: 0 };

export default function ReservaProvider({ children }) {
  // [check-in, check-out] como Date (o react-calendar trabalha com Date)
  const [periodo, setPeriodo] = useState([null, null]);
  const [hospedes, setHospedes] = useState(HOSPEDES_INICIAIS);

  const valor = useMemo(() => {
    const [inicio, fim] = periodo;
    const dataInicio = inicio ? dataParaIso(inicio) : null;
    const dataFim = fim ? dataParaIso(fim) : null;
    const orcamento = dataInicio && dataFim ? calcularOrcamento({ dataInicio, dataFim, hospedes }) : null;
    return {
      periodo,
      setPeriodo,
      limparPeriodo: () => setPeriodo([null, null]),
      hospedes,
      setHospedes,
      dataInicio,
      dataFim,
      orcamento,
    };
  }, [periodo, hospedes]);

  return <ReservaContext.Provider value={valor}>{children}</ReservaContext.Provider>;
}
