import { useState, useEffect } from 'react';
import Calendar from 'react-calendar';
import { Loader2, ArrowRight, ChevronLeft, ChevronRight, RotateCcw, CloudOff, AlertCircle } from 'lucide-react';

import { buscarDatasReservadas } from '../../services/disponibilidadeService';
import { verificarDiaDesabilitado, obterClasseDoAzulejo } from '../../services/calendarRules';
import { dataParaIso, isoParaData, somarDias, contarNoites, JANELA_RESERVA_DIAS } from '../../../shared/datas.js';

import CheckInOut from './CheckInOut';
import LegendaCalendario from './LegendaCalendario';
import FormularioReserva from './FormularioReserva';

// OBRIGATÓRIO: Estilos nativos primeiro, estilos customizados por ÚLTIMO para garantir precedência
import 'react-calendar/dist/Calendar.css';
import './Calendario.css';

export default function Calendario() {
  const [periodoSelecionado, setPeriodoSelecionado] = useState([null, null]);
  const [datasReservadas, setDatasReservadas] = useState([]);
  const [carregando, setCarregando] = useState(true);
  // Se a agenda não carregar, NÃO mostramos tudo como livre: exibimos o erro e um "tentar de novo".
  const [erroCarregamento, setErroCarregamento] = useState(false);
  // Aviso exibido acima do calendário (ex.: datas tomadas enquanto o hóspede preenchia o formulário)
  const [aviso, setAviso] = useState(null);

  // Controla se mostramos o calendário ou o formulário
  const [exibirFormulario, setExibirFormulario] = useState(false);

  // Incrementar a versão dispara uma nova consulta à agenda.
  const [versaoAgenda, setVersaoAgenda] = useState(0);

  useEffect(() => {
    let ativo = true;
    buscarDatasReservadas()
      .then((datas) => {
        if (!ativo) return;
        setDatasReservadas(datas);
        setErroCarregamento(false);
      })
      .catch((err) => {
        console.error('Erro ao sincronizar calendário', err);
        if (ativo) setErroCarregamento(true);
      })
      .finally(() => {
        if (ativo) setCarregando(false);
      });
    return () => {
      ativo = false;
    };
  }, [versaoAgenda]);

  // Recarregar manualmente (botão "Tentar novamente" ou após conflito de datas)
  const carregarDatas = () => {
    setCarregando(true);
    setErroCarregamento(false);
    setVersaoAgenda((v) => v + 1);
  };

  const handleDiaClicado = (date) => {
    setAviso(null);
    const [inicio, fim] = periodoSelecionado;

    if (inicio && fim) {
      setPeriodoSelecionado([null, null]);
      return;
    }

    if (!inicio) {
      setPeriodoSelecionado([date, null]);
      return;
    }

    if (inicio && !fim) {
      if (date.getTime() === inicio.getTime()) {
        setPeriodoSelecionado([null, null]);
        return;
      }
      setPeriodoSelecionado([inicio, date]);
    }
  };

  const [dataInicio, dataFim] = periodoSelecionado || [null, null];
  const noites = dataInicio && dataFim ? contarNoites(dataParaIso(dataInicio), dataParaIso(dataFim)) : 0;
  const dataMaxima = isoParaData(somarDias(dataParaIso(new Date()), JANELA_RESERVA_DIAS));

  return (
    <div className="relative flex w-full flex-col gap-5 overflow-hidden rounded-[2rem] bg-white p-6 shadow-elevada ring-1 ring-verde-casa/5 sm:p-7">
      {exibirFormulario ? (
        <FormularioReserva
          dataInicio={dataInicio}
          dataFim={dataFim}
          noites={noites}
          onVoltar={() => {
            setExibirFormulario(false);
            setPeriodoSelecionado([null, null]);
          }}
          onDatasIndisponiveis={(mensagem) => {
            setExibirFormulario(false);
            setPeriodoSelecionado([null, null]);
            setAviso(mensagem);
            carregarDatas();
          }}
        />
      ) : (
        <>
          <div className="flex items-start justify-between gap-4">
            <div>
              <span className="text-xs font-semibold uppercase tracking-[0.2em] text-onda-casa">Reservas</span>
              <h2 className="mt-1 font-display text-2xl font-medium text-verde-casa">Escolha suas datas</h2>
              <p className="mt-1 text-sm text-slate-500">Selecione o dia de chegada e o de saída.</p>
            </div>
            {!erroCarregamento && <span className="mt-1 inline-flex shrink-0 items-center gap-1.5 rounded-full bg-verde-claro px-2.5 py-1 text-[11px] font-semibold text-verde-casa">
              <span className="relative flex size-2">
                <span className="absolute inline-flex size-full animate-ping rounded-full bg-onda-casa opacity-60" />
                <span className="relative inline-flex size-2 rounded-full bg-onda-casa" />
              </span>
              Ao vivo
            </span>}
          </div>

          <CheckInOut dataInicio={dataInicio} dataFim={dataFim} />

          {aviso && (
            <div role="alert" className="flex animate-fade-up items-start gap-3 rounded-2xl bg-areia-bg px-4 py-3 text-sm text-areia-escura ring-1 ring-areia-casa/30">
              <AlertCircle className="mt-0.5 size-4 shrink-0" />
              <p>{aviso}</p>
            </div>
          )}

          {carregando ? (
            <div className="flex h-[330px] flex-col items-center justify-center gap-3 text-onda-casa">
              <Loader2 className="size-8 animate-spin" />
              <p className="text-xs font-medium text-slate-400">Consultando a disponibilidade...</p>
            </div>
          ) : erroCarregamento ? (
            <div className="flex h-[330px] flex-col items-center justify-center gap-3 px-6 text-center">
              <span className="grid size-14 place-items-center rounded-full bg-areia-clara text-slate-400 ring-1 ring-verde-casa/10">
                <CloudOff className="size-6" />
              </span>
              <p className="font-semibold text-verde-casa">Não foi possível carregar a agenda</p>
              <p className="text-sm text-slate-500">
                Tente novamente em instantes ou fale com a gente pelo WhatsApp.
              </p>
              <button
                onClick={carregarDatas}
                className="mt-1 inline-flex items-center gap-2 rounded-full bg-verde-casa px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-verde-escuro"
              >
                <RotateCcw className="size-4" />
                Tentar novamente
              </button>
            </div>
          ) : (
            <div
              className={`custom-calendar-wrapper ${dataInicio && !dataFim ? 'is-selecting-checkout' : ''} ${
                dataInicio && dataFim ? 'has-range-selected' : ''
              }`}
            >
              <Calendar
                onClickDay={handleDiaClicado}
                value={dataInicio && dataFim ? [dataInicio, dataFim] : dataInicio}
                selectRange={false}
                tileClassName={(props) => obterClasseDoAzulejo(props, datasReservadas, periodoSelecionado)}
                tileDisabled={(props) => verificarDiaDesabilitado(props, datasReservadas, periodoSelecionado)}
                minDate={new Date()}
                maxDate={dataMaxima}
                minDetail="year"
                prev2Label={null}
                next2Label={null}
                prevLabel={<ChevronLeft className="size-4" />}
                nextLabel={<ChevronRight className="size-4" />}
                locale="pt-BR"
              />
            </div>
          )}

          {dataInicio && dataFim ? (
            <div className="flex animate-fade-up flex-col gap-2">
              <button
                onClick={() => setExibirFormulario(true)}
                className="group flex w-full items-center justify-center gap-2 rounded-2xl bg-verde-casa py-4 font-semibold text-white shadow-lg shadow-verde-casa/25 transition-colors hover:bg-verde-escuro"
              >
                Continuar · {noites} {noites === 1 ? 'noite' : 'noites'}
                <ArrowRight className="size-5 transition-transform group-hover:translate-x-1" />
              </button>
              <button
                onClick={() => setPeriodoSelecionado([null, null])}
                className="inline-flex items-center justify-center gap-1.5 py-1 text-xs font-semibold text-slate-400 transition-colors hover:text-areia-escura"
              >
                <RotateCcw className="size-3.5" />
                Limpar datas
              </button>
            </div>
          ) : null}

          <LegendaCalendario />
        </>
      )}
    </div>
  );
}
