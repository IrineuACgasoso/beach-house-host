import { useMemo, useState } from 'react';
import { ReservaContext } from './ReservaContext';
import { useDisponibilidade } from './useDisponibilidade';
import { dataParaIso } from '../../../shared/datas.js';
import { calcularOrcamento } from '../../../shared/precos.js';

const HOSPEDES_INICIAIS = { adultos: 2, criancas: 0, bebes: 0 };

export default function ReservaProvider({ children }) {
  // [check-in, check-out] como Date (o react-calendar trabalha com Date)
  const [periodo, setPeriodo] = useState([null, null]);
  const [hospedes, setHospedes] = useState(HOSPEDES_INICIAIS);

  const disponibilidade = useDisponibilidade();
  const { casa } = disponibilidade;

  const estadia = useMemo(() => {
    const [inicio, fim] = periodo;
    const dataInicio = inicio ? dataParaIso(inicio) : null;
    const dataFim = fim ? dataParaIso(fim) : null;
    const orcamento = casa && dataInicio && dataFim ? calcularOrcamento({ dataInicio, dataFim, hospedes }, casa) : null;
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
  }, [periodo, hospedes, casa]);

  return <ReservaContext.Provider value={{ ...estadia, ...disponibilidade }}>{children}</ReservaContext.Provider>;
}
