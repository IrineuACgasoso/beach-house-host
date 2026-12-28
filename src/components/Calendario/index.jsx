import { useState, useEffect, useRef } from 'react';
import Calendar from 'react-calendar';
import { Loader2, ArrowRight, ChevronLeft, ChevronRight, RotateCcw, CloudOff, AlertCircle, Moon, Clock } from 'lucide-react';

import { buscarDatasReservadas } from '../../services/disponibilidadeService';
import { verificarDiaDesabilitado, obterClasseDoAzulejo, existeCheckoutValido } from '../../services/calendarRules';
import { linkWhatsApp, mensagemReserva } from '../../services/contato';
import { dataParaIso, isoParaData, somarDias, JANELA_RESERVA_DIAS } from '../../../shared/datas.js';
import { CASA } from '../../../shared/casa.js';
import {
  diariaAPartirDe,
  formatarMoeda,
  minimoDaNoite,
  minimoNoitesPara,
  precoDaNoite,
  temporadaDaNoite,
} from '../../../shared/precos.js';
import { useReserva } from '../Reserva/ReservaContext';

import CheckInOut from './CheckInOut';
import SeletorHospedes from './SeletorHospedes';
import ResumoValores from './ResumoValores';
import LegendaCalendario from './LegendaCalendario';
import FormularioReserva from './FormularioReserva';

// OBRIGATÓRIO: Estilos nativos primeiro, estilos customizados por ÚLTIMO para garantir precedência
import 'react-calendar/dist/Calendar.css';
import './Calendario.css';

// O calendário aplica o mínimo de noites de shared/casa.js ao escolher o check-out.
const REGRAS = { minimoNoitesPara };

/** '15:00' -> '15h' · '14:30' -> '14h30' */
const formatarHora = (hora) => {
  const [h, m] = hora.split(':');
  return m === '00' ? `${Number(h)}h` : `${Number(h)}h${m}`;
};

/** Preço curto para caber no quadradinho do dia: 1800 -> '1.800' */
const precoCurto = (valor) => new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 0 }).format(valor);

const PRECO_PADRAO = CASA.precos.diaria;

export default function Calendario() {
  const { periodo, setPeriodo, limparPeriodo, hospedes, setHospedes, dataInicio: inicioIso, dataFim: fimIso, orcamento } =
    useReserva();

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

  const [dataInicio, dataFim] = periodo;

  // Ao escolher o check-out, traz o resumo de valores e o botão para a tela
  // (no desktop o card rola por dentro; no celular, a página).
  const resumoRef = useRef(null);
  useEffect(() => {
    if (fimIso) resumoRef.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }, [fimIso]);

  const handleDiaClicado = (date) => {
    setAviso(null);

    if (dataInicio && dataFim) {
      limparPeriodo();
      return;
    }

    if (!dataInicio) {
      setPeriodo([date, null]);
      return;
    }

    if (date.getTime() === dataInicio.getTime()) {
      limparPeriodo();
      return;
    }
    setPeriodo([dataInicio, date]);
  };

  const dataMaxima = isoParaData(somarDias(dataParaIso(new Date()), JANELA_RESERVA_DIAS));

  const diaDesabilitado = (props) => verificarDiaDesabilitado(props, datasReservadas, periodo, REGRAS);

  // Preço da noite embaixo de cada dia livre
  const conteudoDoDia = (props) => {
    if (props.view !== 'month' || diaDesabilitado(props)) return null;
    const dia = dataParaIso(props.date);
    if (datasReservadas.includes(dia)) return null;
    const { valor } = precoDaNoite(dia);
    return (
      <span className={`tile-preco ${valor > PRECO_PADRAO ? 'tile-preco--alta' : ''}`} aria-hidden="true">
        {precoCurto(valor)}
      </span>
    );
  };

  // Escolhendo o check-out: mostra o mínimo de noites (ou avisa se não há janela suficiente)
  const escolhendoSaida = Boolean(inicioIso && !fimIso);
  const minimoCheckIn = escolhendoSaida ? minimoDaNoite(inicioIso) : null;
  const temporadaCheckIn = escolhendoSaida ? temporadaDaNoite(inicioIso)?.nome : null;
  const semSaidaPossivel = escolhendoSaida && !existeCheckoutValido(inicioIso, datasReservadas, REGRAS);

  const usaMedia = orcamento && orcamento.linhas.length > 1;

  return (
    // No desktop o card é fixo (sticky): limitado à altura da tela, rola por dentro se precisar.
    <div className="relative flex w-full flex-col gap-5 overflow-hidden rounded-[2rem] bg-white p-6 shadow-elevada ring-1 ring-verde-casa/5 [scrollbar-width:thin] sm:p-7 lg:max-h-[calc(100dvh-7.5rem)] lg:overflow-y-auto">
      {exibirFormulario ? (
        <FormularioReserva
          onVoltar={() => setExibirFormulario(false)}
          onConcluir={() => {
            setExibirFormulario(false);
            limparPeriodo();
            carregarDatas();
          }}
          onDatasIndisponiveis={(mensagem) => {
            setExibirFormulario(false);
            limparPeriodo();
            setAviso(mensagem);
            carregarDatas();
          }}
        />
      ) : (
        <>
          {/* Preço em destaque, como nos apps de aluguel */}
          <div className="flex items-start justify-between gap-4">
            <div>
              <span className="text-xs font-semibold uppercase tracking-[0.2em] text-onda-escura">
                {orcamento ? 'Sua estadia' : 'A partir de'}
              </span>
              <p className="mt-1 flex items-baseline gap-1.5">
                <span className="font-display text-3xl font-medium text-verde-casa">
                  {formatarMoeda(orcamento ? orcamento.mediaPorNoite : diariaAPartirDe())}
                </span>
                <span className="text-sm text-slate-500">/ noite{usaMedia ? ' (média)' : ''}</span>
              </p>
              <p className="mt-1 text-sm text-slate-500">
                {orcamento
                  ? `${orcamento.noites} ${orcamento.noites === 1 ? 'noite' : 'noites'} · total ${formatarMoeda(orcamento.total)}`
                  : escolhendoSaida
                    ? 'Agora escolha o dia de saída.'
                    : 'Escolha as datas para ver o total.'}
              </p>
            </div>
            {!erroCarregamento && <span className="mt-1 inline-flex shrink-0 items-center gap-1.5 rounded-full bg-verde-claro px-2.5 py-1 text-[11px] font-semibold text-verde-casa">
              <span className="relative flex size-2">
                <span className="absolute inline-flex size-full animate-ping rounded-full bg-onda-casa opacity-60" />
                <span className="relative inline-flex size-2 rounded-full bg-onda-casa" />
              </span>
              Ao vivo
            </span>}
          </div>

          <div className="flex flex-col gap-2">
            <CheckInOut dataInicio={dataInicio} dataFim={dataFim} />
            <SeletorHospedes hospedes={hospedes} onChange={setHospedes} />
          </div>

          {aviso && (
            <div role="alert" className="flex animate-fade-up items-start gap-3 rounded-2xl bg-areia-bg px-4 py-3 text-sm text-areia-escura ring-1 ring-areia-casa/30">
              <AlertCircle className="mt-0.5 size-4 shrink-0" />
              <p>{aviso}</p>
            </div>
          )}

          {escolhendoSaida && !carregando && !erroCarregamento && (
            semSaidaPossivel ? (
              <div role="alert" className="flex animate-fade-up items-start gap-3 rounded-2xl bg-areia-bg px-4 py-3 text-sm text-areia-escura ring-1 ring-areia-casa/30">
                <AlertCircle className="mt-0.5 size-4 shrink-0" />
                <p>
                  Não há noites livres suficientes a partir dessa data (mínimo de {minimoCheckIn} noites). Escolha outro
                  dia de chegada.
                </p>
              </div>
            ) : (
              <p className="flex animate-fade-in items-center gap-2 rounded-2xl bg-onda-clara/60 px-4 py-2.5 text-xs font-medium text-verde-casa">
                <Moon className="size-3.5 shrink-0" />
                Estadia mínima de {minimoCheckIn} {minimoCheckIn === 1 ? 'noite' : 'noites'}
                {temporadaCheckIn ? ` · ${temporadaCheckIn}` : ''}
              </p>
            )
          )}

          {carregando ? (
            <div className="flex h-[330px] flex-col items-center justify-center gap-3 text-onda-casa">
              <Loader2 className="size-8 animate-spin" />
              <p className="text-xs font-medium text-slate-500">Consultando a disponibilidade...</p>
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
              className={`custom-calendar-wrapper ${escolhendoSaida ? 'is-selecting-checkout' : ''} ${
                orcamento ? 'has-range-selected' : ''
              }`}
            >
              <Calendar
                onClickDay={handleDiaClicado}
                value={dataInicio && dataFim ? [dataInicio, dataFim] : dataInicio}
                selectRange={false}
                tileClassName={(props) => obterClasseDoAzulejo(props, datasReservadas, periodo)}
                tileDisabled={diaDesabilitado}
                tileContent={conteudoDoDia}
                minDate={new Date()}
                maxDate={dataMaxima}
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
          )}

          {orcamento ? (
            <div ref={resumoRef} className="flex animate-fade-up scroll-mb-6 flex-col gap-4">
              <ResumoValores orcamento={orcamento} />

              <div className="flex flex-col gap-2">
                <button
                  onClick={() => setExibirFormulario(true)}
                  className="group flex w-full items-center justify-center gap-2 rounded-2xl bg-verde-casa py-4 font-semibold text-white shadow-lg shadow-verde-casa/25 transition-colors hover:bg-verde-escuro"
                >
                  Solicitar reserva
                  <ArrowRight className="size-5 transition-transform group-hover:translate-x-1" />
                </button>
                <p className="text-center text-xs text-slate-500">
                  Nada é cobrado agora: confirmamos a disponibilidade e combinamos o pagamento com você.
                </p>
              </div>

              <div className="flex items-center justify-center gap-4 text-xs font-semibold">
                <a
                  href={linkWhatsApp(mensagemReserva({ dataInicio: inicioIso, dataFim: fimIso, hospedes, orcamento }))}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-onda-escura transition-colors hover:text-verde-casa"
                >
                  Prefere conversar? Enviar pelo WhatsApp
                </a>
                <span className="text-slate-200" aria-hidden="true">|</span>
                <button
                  onClick={limparPeriodo}
                  className="inline-flex items-center gap-1.5 text-slate-500 transition-colors hover:text-areia-escura"
                >
                  <RotateCcw className="size-3.5" />
                  Limpar datas
                </button>
              </div>
            </div>
          ) : null}

          <p className="flex items-center justify-center gap-2 text-xs text-slate-500">
            <Clock className="size-3.5 text-onda-casa" />
            Check-in a partir das {formatarHora(CASA.horarios.checkIn)} · Check-out até {formatarHora(CASA.horarios.checkOut)}
          </p>

          <LegendaCalendario />
        </>
      )}
    </div>
  );
}
