import { useState } from 'react';
import Calendar from 'react-calendar';
import { ChevronLeft, ChevronRight, Loader2, Lock } from 'lucide-react';
import { dataParaIso, isoParaData } from '../../../shared/datas.js';
import { formatarData } from '../../../shared/idiomas.js';
import Aviso from '../../ui/Aviso';
import Botao from '../../ui/Botao';
import Campo from '../../ui/Campo';
import Cartao from '../../ui/Cartao';
import { bloquear } from './painelService';
import { SITUACOES } from './situacoes';

import 'react-calendar/dist/Calendar.css';
import '../reserva/Calendario.css';
import './Painel.css';

const LEGENDA = [['dia-confirmada', 'Reservado'], ['dia-pendente', 'Pedido em aberto'], ['dia-bloqueado', 'Bloqueado']];

/** Calendário com tudo o que ocupa a casa. Um toque marca o primeiro dia a fechar; o segundo, o último. */
export default function BloquearDatas({ hoje, limite, noites, onBloqueado, onErro }) {
  const [de, setDe] = useState('');
  const [ate, setAte] = useState('');
  const [motivo, setMotivo] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState(null);

  const escolher = (data) => {
    const dia = dataParaIso(data);
    setErro(null);
    if (de && !ate && dia >= de) return setAte(dia);
    setDe(dia);
    setAte('');
  };

  const classeDoDia = ({ date, view }) => {
    if (view !== 'month') return '';
    const dia = dataParaIso(date);
    if (noites[dia]) return SITUACOES[noites[dia].tipo].dia;
    const fim = ate || de;
    if (!de || dia < de || dia > fim) return '';
    if (dia !== de && dia !== fim) return 'react-calendar__tile--range';
    return `${dia === de ? 'react-calendar__tile--rangeStart' : ''} ${dia === fim ? 'react-calendar__tile--rangeEnd' : ''}`;
  };

  const enviar = async (evento) => {
    evento.preventDefault();
    setErro(null);
    setEnviando(true);
    try {
      const ultimo = ate || de;
      await bloquear({ de, ate: ultimo, motivo });
      setDe('');
      setAte('');
      setMotivo('');
      onBloqueado(de === ultimo ? `${formatarData(de)} está indisponível.` : `${formatarData(de)} a ${formatarData(ultimo)}: indisponível.`);
    } catch (falha) {
      if (!onErro(falha)) setErro(falha.message);
    } finally {
      setEnviando(false);
    }
  };

  return (
    <Cartao id="calendario" className="flex scroll-mt-5 flex-col gap-5 p-5 shadow-elevada sm:p-7">
      <div>
        <h2 className="font-display text-2xl font-medium text-verde-casa">Calendário</h2>
        <p className="mt-1 text-sm text-slate-600">Para fechar datas, toque no primeiro e no último dia.</p>
      </div>

      <div className="custom-calendar-wrapper has-range-selected">
        <Calendar
          onClickDay={escolher}
          value={null}
          tileClassName={classeDoDia}
          tileDisabled={({ date, view }) => view === 'month' && Boolean(noites[dataParaIso(date)])}
          minDate={isoParaData(hoje)}
          maxDate={isoParaData(limite)}
          minDetail="year"
          prev2Label={null}
          next2Label={null}
          prevLabel={<ChevronLeft className="size-4" />}
          nextLabel={<ChevronRight className="size-4" />}
          prevAriaLabel="Período anterior"
          nextAriaLabel="Próximo período"
          locale="pt-BR"
        />
      </div>

      <div className="flex flex-wrap gap-x-5 gap-y-2 text-xs font-medium text-slate-600">
        {LEGENDA.map(([classe, texto]) => (
          <span key={classe} className="flex items-center gap-2"><span className={`${classe} size-3.5 rounded-md`} />{texto}</span>
        ))}
      </div>

      <form onSubmit={enviar} className="flex flex-col gap-4 border-t border-verde-claro pt-5">
        <div className="grid grid-cols-2 gap-3">
          <Campo
            id="de" rotulo="Primeiro dia" type="date" required min={hoje} max={limite}
            value={de} onChange={({ target }) => setDe(target.value)}
          />
          <Campo
            id="ate" rotulo="Último dia" type="date" min={de || hoje} max={limite}
            value={ate} onChange={({ target }) => setAte(target.value)}
          />
        </div>
        <Campo
          id="motivo" rotulo="Motivo (opcional, só você vê)" type="text" maxLength={100} placeholder="Ex.: manutenção da piscina"
          value={motivo} onChange={({ target }) => setMotivo(target.value)}
        />
        <p className="text-xs leading-relaxed text-slate-500">
          Ninguém dorme na casa nas noites desses dias. Um hóspede ainda pode sair na manhã do primeiro dia ou chegar no dia seguinte ao último.
        </p>
        {erro && <Aviso tipo="erro">{erro}</Aviso>}
        <Botao type="submit" tamanho="bloco" disabled={enviando || !de}>
          {enviando ? <Loader2 className="size-5 animate-spin" /> : <Lock className="size-5" />}
          Deixar indisponível
        </Botao>
      </form>
    </Cartao>
  );
}
