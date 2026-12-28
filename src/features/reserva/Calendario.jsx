import { useEffect, useRef, useState } from 'react';
import Calendar from 'react-calendar';
import { Loader2, ArrowRight, ChevronLeft, ChevronRight, RotateCcw, CloudOff, Moon, Clock } from 'lucide-react';

import { verificarDiaDesabilitado, obterClasseDoAzulejo, existeCheckoutValido } from './calendarRules';
import { linkWhatsApp, mensagemReserva } from '../contato/contato';
import { dataParaIso, isoParaData, somarDias, JANELA_RESERVA_DIAS } from '../../../shared/datas.js';
import { CASA } from '../../../shared/casa.js';
import {
  diariaAPartirDe,
  minimoDaNoite,
  minimoNoitesPara,
  precoDaNoite,
  temporadaDaNoite,
} from '../../../shared/precos.js';
import { useReserva } from './ReservaContext';
import { useIdioma } from '../../i18n/IdiomaContext';

import Aviso from '../../ui/Aviso';
import Botao from '../../ui/Botao';
import CheckInOut from './CheckInOut';
import SeletorHospedes from './SeletorHospedes';
import ResumoValores from './ResumoValores';
import LegendaCalendario from './LegendaCalendario';
import FormularioReserva from './FormularioReserva';

// OBRIGATÓRIO: Estilos nativos primeiro, estilos customizados por ÚLTIMO para garantir precedência
import 'react-calendar/dist/Calendar.css';
import './Calendario.css';

/** Preço curto para caber no quadradinho do dia: 1800 -> '1.800' */
const precoCurto = (valor, idioma) =>
  new Intl.NumberFormat(idioma === 'en' ? 'en-US' : 'pt-BR', { maximumFractionDigits: 0 }).format(valor);

export default function Calendario() {
  // Se a agenda não carregar, NÃO mostramos tudo como livre: exibimos o erro e um "tentar de novo".
  const {
    periodo, setPeriodo, limparPeriodo, hospedes, setHospedes, dataInicio: inicioIso, dataFim: fimIso, orcamento,
    casa, datasReservadas, carregando, erro: erroCarregamento, recarregar,
  } = useReserva();
  const i = useIdioma();
  const { t: { reserva: t }, comum, moeda } = i;
  // O calendário aplica o mínimo de noites em vigor ao escolher o check-out.
  const regras = { minimoNoitesPara: (inicio, fim) => minimoNoitesPara(inicio, fim, casa) };
  // Aviso exibido acima do calendário (ex.: datas tomadas enquanto o hóspede preenchia o formulário)
  const [aviso, setAviso] = useState(null);

  // Controla se mostramos o calendário ou o formulário
  const [exibirFormulario, setExibirFormulario] = useState(false);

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

  const diaDesabilitado = (props) => verificarDiaDesabilitado(props, datasReservadas, periodo, regras);

  // Preço da noite embaixo de cada dia livre
  const conteudoDoDia = (props) => {
    if (props.view !== 'month' || diaDesabilitado(props)) return null;
    const dia = dataParaIso(props.date);
    if (datasReservadas.includes(dia)) return null;
    const { valor } = precoDaNoite(dia, casa);
    return (
      <span className={`tile-preco ${valor > casa.precos.diaria ? 'tile-preco--alta' : ''}`} aria-hidden="true">
        {precoCurto(valor, i.idioma)}
      </span>
    );
  };

  // Escolhendo o check-out: mostra o mínimo de noites (ou avisa se não há janela suficiente)
  const escolhendoSaida = Boolean(casa && inicioIso && !fimIso);
  const minimoCheckIn = escolhendoSaida ? comum.noites(minimoDaNoite(inicioIso, casa)) : null;
  const temporadaCheckIn = escolhendoSaida ? temporadaDaNoite(inicioIso, casa)?.nome : null;
  const semSaidaPossivel = escolhendoSaida && !existeCheckoutValido(inicioIso, datasReservadas, regras);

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
            recarregar();
          }}
          onDatasIndisponiveis={(mensagem) => {
            setExibirFormulario(false);
            limparPeriodo();
            setAviso(mensagem);
            recarregar();
          }}
        />
      ) : (
        <>
          {/* Preço em destaque, como nos apps de aluguel */}
          <div className="flex items-start justify-between gap-4">
            <div>
              <span className="text-xs font-semibold uppercase tracking-[0.2em] text-onda-escura">
                {orcamento ? t.suaEstadia : t.aPartirDe}
              </span>
              <p className="mt-1 flex items-baseline gap-1.5">
                <span className="font-display text-3xl font-medium text-verde-casa">
                  {casa ? moeda(orcamento ? orcamento.mediaPorNoite : diariaAPartirDe(casa)) : '—'}
                </span>
                <span className="text-sm text-slate-500">{t.porNoite}{usaMedia ? ` ${t.media}` : ''}</span>
              </p>
              <p className="mt-1 text-sm text-slate-500">
                {orcamento
                  ? `${comum.noites(orcamento.noites)} · ${t.total} ${moeda(orcamento.total)}`
                  : escolhendoSaida
                    ? t.escolhaSaidaAgora
                    : t.escolhaDatas}
              </p>
              {t.moeda && <p className="mt-1 text-xs text-slate-500">{t.moeda}</p>}
            </div>
            {!erroCarregamento && <span className="mt-1 inline-flex shrink-0 items-center gap-1.5 rounded-full bg-verde-claro px-2.5 py-1 text-[11px] font-semibold text-verde-casa">
              <span className="relative flex size-2">
                <span className="absolute inline-flex size-full animate-ping rounded-full bg-onda-casa opacity-60" />
                <span className="relative inline-flex size-2 rounded-full bg-onda-casa" />
              </span>
              {t.aoVivo}
            </span>}
          </div>

          <div className="flex flex-col gap-2">
            <CheckInOut dataInicio={dataInicio} dataFim={dataFim} />
            <SeletorHospedes hospedes={hospedes} onChange={setHospedes} />
          </div>

          {aviso && <Aviso>{aviso}</Aviso>}

          {escolhendoSaida && !carregando && !erroCarregamento && (
            semSaidaPossivel ? (
              <Aviso>{t.semSaida(minimoCheckIn)}</Aviso>
            ) : (
              <p className="flex animate-fade-in items-center gap-2 rounded-2xl bg-onda-clara/60 px-4 py-2.5 text-xs font-medium text-verde-casa">
                <Moon className="size-3.5 shrink-0" />
                {t.minimo(minimoCheckIn)}
                {temporadaCheckIn ? ` · ${i.temporada(temporadaCheckIn)}` : ''}
              </p>
            )
          )}

          {carregando ? (
            <div className="flex h-[330px] flex-col items-center justify-center gap-3 text-onda-casa">
              <Loader2 className="size-8 animate-spin" />
              <p className="text-xs font-medium text-slate-500">{t.consultando}</p>
            </div>
          ) : erroCarregamento ? (
            <div className="flex h-[330px] flex-col items-center justify-center gap-3 px-6 text-center">
              <span className="grid size-14 place-items-center rounded-full bg-areia-clara text-slate-400 ring-1 ring-verde-casa/10">
                <CloudOff className="size-6" />
              </span>
              <p className="font-semibold text-verde-casa">{t.erroTitulo}</p>
              <p className="text-sm text-slate-500">
                {t.erroTexto}
              </p>
              <Botao
                tamanho="pequeno"
                onClick={recarregar}
                className="mt-1"
              >
                <RotateCcw className="size-4" />
                {t.tentar}
              </Botao>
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
                prevAriaLabel={t.periodoAnterior}
                nextAriaLabel={t.proximoPeriodo}
                locale={i.locale}
              />
            </div>
          )}

          {orcamento ? (
            <div ref={resumoRef} className="flex animate-fade-up scroll-mb-6 flex-col gap-4">
              <ResumoValores orcamento={orcamento} />

              <div className="flex flex-col gap-2">
                <Botao
                  tamanho="bloco"
                  onClick={() => setExibirFormulario(true)}
                  className="group shadow-lg shadow-verde-casa/25"
                >
                  {t.solicitar}
                  <ArrowRight className="size-5 transition-transform group-hover:translate-x-1" />
                </Botao>
                <p className="text-center text-xs text-slate-500">
                  {t.nadaCobrado}
                </p>
              </div>

              <div className="flex items-center justify-center gap-4 text-xs font-semibold">
                <a
                  href={linkWhatsApp(mensagemReserva({ dataInicio: inicioIso, dataFim: fimIso, hospedes, orcamento }, i))}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-onda-escura transition-colors hover:text-verde-casa"
                >
                  {t.prefereConversar}
                </a>
                <span className="text-slate-200" aria-hidden="true">|</span>
                <button
                  onClick={limparPeriodo}
                  className="inline-flex items-center gap-1.5 text-slate-500 transition-colors hover:text-areia-escura"
                >
                  <RotateCcw className="size-3.5" />
                  {t.limpar}
                </button>
              </div>
            </div>
          ) : null}

          <p className="flex items-center justify-center gap-2 text-xs text-slate-500">
            <Clock className="size-3.5 text-onda-casa" />
            {t.horarios(i.hora(CASA.horarios.checkIn), i.hora(CASA.horarios.checkOut))}
          </p>

          <LegendaCalendario />
        </>
      )}
    </div>
  );
}
