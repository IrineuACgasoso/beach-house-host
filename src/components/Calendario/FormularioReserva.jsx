// src/components/Calendario/FormularioReserva.jsx

import { useState } from 'react';
import { ArrowLeft, Loader2, Send, CheckCircle2, CalendarDays, AlertCircle, Users, MessageCircle } from 'lucide-react';
import { enviarSolicitacaoReserva } from '../../services/agendaService';
import { linkWhatsApp, mensagemReserva } from '../../services/contato';
import { descreverHospedes, formatarMoeda } from '../../../shared/precos.js';
import { useReserva } from '../Reserva/ReservaContext';

const estiloCampo =
  'w-full rounded-xl border-0 bg-areia-clara px-3.5 py-3 text-sm text-slate-800 ring-1 ring-verde-casa/10 transition placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-onda-casa aria-invalid:ring-red-300 aria-invalid:bg-red-50/40';
const estiloRotulo = 'mb-1.5 block text-xs font-semibold text-slate-600';

function Campo({ id, rotulo, erro, children }) {
  return (
    <div>
      <label htmlFor={id} className={estiloRotulo}>{rotulo}</label>
      {children}
      {erro && (
        <p id={`${id}-erro`} className="mt-1.5 text-xs font-medium text-red-600">{erro}</p>
      )}
    </div>
  );
}

export default function FormularioReserva({ onVoltar, onConcluir, onDatasIndisponiveis }) {
  const { periodo, hospedes, orcamento, dataInicio: inicioIso, dataFim: fimIso } = useReserva();
  const [dataInicio, dataFim] = periodo;
  const { noites, total } = orcamento;
  const [formData, setFormData] = useState({
    nome: '',
    email: '',
    telefone: '',
    observacoes: '',
    website: '', // honeypot: invisível para pessoas, preenchido por robôs
  });
  const [carregando, setCarregando] = useState(false);
  const [sucesso, setSucesso] = useState(false);
  const [erroGeral, setErroGeral] = useState(null);
  const [errosCampos, setErrosCampos] = useState({});

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (errosCampos[name]) setErrosCampos((prev) => ({ ...prev, [name]: undefined }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setCarregando(true);
    setErroGeral(null);
    setErrosCampos({});

    try {
      // O servidor recalcula o valor; o total enviado só serve para detectar preço desatualizado.
      await enviarSolicitacaoReserva({ ...formData, dataInicio, dataFim, hospedes, totalEstimado: total });
      setSucesso(true);
    } catch (error) {
      console.error('Erro ao enviar reserva', error);
      if (error.codigo === 'DATAS_INDISPONIVEIS' && onDatasIndisponiveis) {
        onDatasIndisponiveis(error.message);
        return;
      }
      const { datas, hospedes: erroHospedes, ...campos } = error.campos || {};
      setErrosCampos(campos);
      setErroGeral(datas || erroHospedes || error.message);
    } finally {
      setCarregando(false);
    }
  };

  const atributosErro = (nome) =>
    errosCampos[nome] ? { 'aria-invalid': true, 'aria-describedby': `${nome}-erro` } : {};

  const inicioFormatado = dataInicio.toLocaleDateString('pt-BR');
  const fimFormatado = dataFim.toLocaleDateString('pt-BR');

  // Tela de sucesso
  if (sucesso) {
    return (
      <div className="flex animate-scale-in flex-col items-center gap-4 py-6 text-center">
        <span className="grid size-20 place-items-center rounded-full bg-verde-claro">
          <CheckCircle2 className="size-10 text-verde-casa" />
        </span>

        <h3 className="font-display text-3xl font-medium text-verde-casa">Pedido enviado!</h3>

        <p className="text-sm leading-relaxed text-slate-600">
          Recebemos sua solicitação para os dias <strong className="text-areia-escura">{inicioFormatado}</strong> até{' '}
          <strong className="text-areia-escura">{fimFormatado}</strong>.
        </p>

        <p className="text-sm leading-relaxed text-slate-600">
          Em breve entraremos em contato pelo WhatsApp para confirmar os detalhes. Quer agilizar? Mande uma
          mensagem com o resumo do pedido.
        </p>

        <div className="mt-4 flex w-full flex-col gap-2">
          <a
            href={linkWhatsApp(mensagemReserva({ dataInicio: inicioIso, dataFim: fimIso, hospedes, orcamento }))}
            target="_blank"
            rel="noopener noreferrer"
            className="flex w-full items-center justify-center gap-2 rounded-2xl bg-[#25D366] py-4 font-semibold text-white transition-opacity hover:opacity-90"
          >
            <MessageCircle className="size-5" />
            Enviar resumo no WhatsApp
          </a>
          <button
            onClick={onConcluir}
            className="w-full rounded-2xl py-3 text-sm font-semibold text-verde-casa ring-1 ring-verde-casa/15 transition-colors hover:bg-verde-claro"
          >
            Voltar ao calendário
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex animate-fade-up flex-col gap-5">
      <div className="flex items-center gap-3">
        <button
          onClick={onVoltar}
          aria-label="Voltar ao calendário"
          className="grid size-10 place-items-center rounded-full bg-areia-clara text-slate-500 ring-1 ring-verde-casa/10 transition-colors hover:text-verde-casa"
        >
          <ArrowLeft className="size-5" />
        </button>
        <div>
          <span className="text-xs font-semibold uppercase tracking-[0.2em] text-onda-casa">Quase lá</span>
          <h3 className="font-display text-2xl font-medium leading-tight text-verde-casa">Seus dados</h3>
        </div>
      </div>

      {/* Resumo da estadia */}
      <div className="flex flex-col gap-2 rounded-2xl bg-verde-claro px-4 py-3 text-sm text-verde-casa">
        <p className="flex items-center gap-3">
          <CalendarDays className="size-4 shrink-0" />
          <span>
            <strong>{inicioFormatado}</strong> → <strong>{fimFormatado}</strong>
            <span className="text-verde-casa/60"> · {noites} {noites === 1 ? 'noite' : 'noites'}</span>
          </span>
        </p>
        <p className="flex items-center gap-3">
          <Users className="size-4 shrink-0" />
          <span>{descreverHospedes(hospedes)}</span>
        </p>
        <p className="flex items-baseline justify-between gap-3 border-t border-verde-casa/10 pt-2">
          <span className="font-semibold">Total estimado</span>
          <span className="font-display text-lg font-medium tabular-nums">{formatarMoeda(total)}</span>
        </p>
      </div>

      <form onSubmit={handleSubmit} className="relative flex flex-col gap-4">
        {/* Honeypot anti-robô: fora da tela, fora do tab e ignorado por leitores de tela */}
        <div aria-hidden="true" className="absolute -left-[9999px] size-px overflow-hidden">
          <label htmlFor="website">Não preencha este campo</label>
          <input
            id="website" type="text" name="website" tabIndex={-1} autoComplete="off"
            value={formData.website} onChange={handleInputChange}
          />
        </div>

        <Campo id="nome" rotulo="Nome completo" erro={errosCampos.nome}>
          <input
            id="nome" type="text" name="nome" required minLength={2} maxLength={100} autoComplete="name"
            value={formData.nome} onChange={handleInputChange} {...atributosErro('nome')}
            className={estiloCampo}
            placeholder="Ex: João da Silva"
          />
        </Campo>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Campo id="telefone" rotulo="WhatsApp" erro={errosCampos.telefone}>
            <input
              id="telefone" type="tel" name="telefone" required autoComplete="tel" inputMode="tel" maxLength={20}
              value={formData.telefone} onChange={handleInputChange} {...atributosErro('telefone')}
              className={estiloCampo}
              placeholder="(00) 00000-0000"
            />
          </Campo>
          <Campo id="email" rotulo="E-mail" erro={errosCampos.email}>
            <input
              id="email" type="email" name="email" required maxLength={254} autoComplete="email"
              value={formData.email} onChange={handleInputChange} {...atributosErro('email')}
              className={estiloCampo}
              placeholder="seu@email.com"
            />
          </Campo>
        </div>

        <Campo
          id="observacoes"
          rotulo={<>Observações <span className="font-normal text-slate-400">(opcional)</span></>}
          erro={errosCampos.observacoes}
        >
          <textarea
            id="observacoes" name="observacoes" rows="3" maxLength={1000}
            value={formData.observacoes} onChange={handleInputChange} {...atributosErro('observacoes')}
            className={`${estiloCampo} resize-none`}
            placeholder="Algum pedido especial?"
          />
        </Campo>

        {erroGeral && (
          <div role="alert" className="flex animate-fade-up items-start gap-3 rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-700 ring-1 ring-red-200">
            <AlertCircle className="mt-0.5 size-4 shrink-0" />
            <p>{erroGeral}</p>
          </div>
        )}

        <button
          type="submit"
          disabled={carregando}
          className="mt-1 flex w-full items-center justify-center gap-2 rounded-2xl bg-verde-casa py-4 font-semibold text-white shadow-lg shadow-verde-casa/25 transition-colors hover:bg-verde-escuro disabled:opacity-70"
        >
          {carregando ? <Loader2 className="size-5 animate-spin" /> : <Send className="size-5" />}
          {carregando ? 'Enviando...' : 'Solicitar reserva'}
        </button>
      </form>
    </div>
  );
}
