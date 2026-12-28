// src/components/Calendario/FormularioReserva.jsx

import { useRef, useState } from 'react';
import { track } from '@vercel/analytics';
import { ArrowLeft, Loader2, Send, CalendarDays, AlertCircle, Users } from 'lucide-react';
import { enviarSolicitacaoReserva } from '../../services/agendaService';
import { CHAVE_TURNSTILE } from '../../services/turnstile';
import { formatarTelefone } from '../../../shared/telefone.js';
import { validarContato } from '../../../shared/validacao.js';
import { URL_POLITICA } from '../../../shared/privacidade.js';
import { descreverHospedes, formatarMoeda } from '../../../shared/precos.js';
import { useReserva } from '../Reserva/ReservaContext';
import { useToast } from '../ui/ToastContext';
import PedidoEnviado from './PedidoEnviado';
import VerificacaoHumana from './VerificacaoHumana';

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
  const { periodo, hospedes, orcamento } = useReserva();
  const [dataInicio, dataFim] = periodo;
  const { noites, total } = orcamento;
  const [formData, setFormData] = useState({
    nome: '',
    email: '',
    telefone: '',
    observacoes: '',
    consentimento: false,
    website: '', // honeypot: invisível para pessoas, preenchido por robôs
  });
  const [carregando, setCarregando] = useState(false);
  const [enviado, setEnviado] = useState(null); // resposta da API depois do envio
  const [erroGeral, setErroGeral] = useState(null);
  const [errosCampos, setErrosCampos] = useState({});
  const [tokenHumano, setTokenHumano] = useState(null);
  const [tentativa, setTentativa] = useState(0); // muda a cada falha: gera um novo token anti-robô
  const formRef = useRef(null);
  const avisar = useToast();

  const mudarCampo = (nome, valor) => {
    const novos = { ...formData, [nome]: valor };
    setFormData(novos);
    // Com o erro já na tela, ele some assim que o campo fica certo.
    if (errosCampos[nome]) setErrosCampos((prev) => ({ ...prev, [nome]: validarContato(novos).erros[nome] }));
  };

  const handleInputChange = ({ target }) => mudarCampo(target.name, target.type === 'checkbox' ? target.checked : target.value);

  // Só aplica a máscara com o cursor no fim; no meio do número, ela faria o cursor pular.
  const handleTelefone = ({ target }) => {
    const noFim = target.selectionStart === target.value.length;
    mudarCampo('telefone', noFim ? formatarTelefone(target.value) : target.value);
  };

  // Ao sair de um campo preenchido, confere na hora (campo vazio só é cobrado no envio).
  const handleBlur = ({ target: { name, value } }) => {
    if (!value.trim()) return;
    const novos = name === 'telefone' ? { ...formData, telefone: formatarTelefone(value) } : formData;
    setFormData(novos);
    setErrosCampos((prev) => ({ ...prev, [name]: validarContato(novos).erros[name] }));
  };

  const mostrarErros = (erros) => {
    setErrosCampos(erros);
    const primeiro = ['nome', 'telefone', 'email', 'observacoes', 'consentimento'].find((nome) => erros[nome]);
    if (primeiro) formRef.current?.elements[primeiro]?.focus();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErroGeral(null);

    const { erros } = validarContato(formData);
    mostrarErros(erros);
    if (Object.keys(erros).length > 0) return;
    if (CHAVE_TURNSTILE && !tokenHumano) {
      setErroGeral('Aguarde a verificação de segurança terminar e envie de novo.');
      return;
    }

    setCarregando(true);
    try {
      // O servidor recalcula o valor; o total enviado só serve para detectar preço desatualizado.
      const resposta = await enviarSolicitacaoReserva({
        ...formData, dataInicio, dataFim, hospedes, totalEstimado: total, turnstileToken: tokenHumano ?? undefined,
      });
      setEnviado(resposta);
      avisar('Pedido enviado!');
      track('pedido_enviado', { noites }); // conversão, sem dados pessoais
    } catch (error) {
      console.error('Erro ao enviar reserva', error);
      if (error.codigo === 'DATAS_INDISPONIVEIS' && onDatasIndisponiveis) {
        avisar('Essas datas não estão mais livres.', 'erro');
        onDatasIndisponiveis(error.message);
        return;
      }
      const { datas, hospedes: erroHospedes, ...campos } = error.campos || {};
      mostrarErros(campos);
      setErroGeral(datas || erroHospedes || error.message);
      // O token vale para um envio só: pede outro para a próxima tentativa.
      setTokenHumano(null);
      setTentativa((n) => n + 1);
    } finally {
      setCarregando(false);
    }
  };

  const atributosErro = (nome) =>
    errosCampos[nome] ? { 'aria-invalid': true, 'aria-describedby': `${nome}-erro` } : {};

  if (enviado) {
    return <PedidoEnviado email={formData.email.trim()} emailEnviado={enviado.emailEnviado} onConcluir={onConcluir} />;
  }

  const inicioFormatado = dataInicio.toLocaleDateString('pt-BR');
  const fimFormatado = dataFim.toLocaleDateString('pt-BR');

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
          <span className="text-xs font-semibold uppercase tracking-[0.2em] text-onda-escura">Quase lá</span>
          <h3 className="font-display text-2xl font-medium leading-tight text-verde-casa">Seus dados</h3>
        </div>
      </div>

      {/* Resumo da estadia */}
      <div className="flex flex-col gap-2 rounded-2xl bg-verde-claro px-4 py-3 text-sm text-verde-casa">
        <p className="flex items-center gap-3">
          <CalendarDays className="size-4 shrink-0" />
          <span>
            <strong>{inicioFormatado}</strong> → <strong>{fimFormatado}</strong>
            <span className="text-verde-casa/80"> · {noites} {noites === 1 ? 'noite' : 'noites'}</span>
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

      <form ref={formRef} onSubmit={handleSubmit} noValidate className="relative flex flex-col gap-4">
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
            value={formData.nome} onChange={handleInputChange} onBlur={handleBlur} {...atributosErro('nome')}
            className={estiloCampo}
            placeholder="Ex: João da Silva"
          />
        </Campo>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Campo id="telefone" rotulo="WhatsApp" erro={errosCampos.telefone}>
            <input
              id="telefone" type="tel" name="telefone" required autoComplete="tel" inputMode="tel" maxLength={20}
              value={formData.telefone} onChange={handleTelefone} onBlur={handleBlur} {...atributosErro('telefone')}
              className={estiloCampo}
              placeholder="(00) 00000-0000"
            />
          </Campo>
          <Campo id="email" rotulo="E-mail" erro={errosCampos.email}>
            <input
              id="email" type="email" name="email" required maxLength={254} autoComplete="email"
              value={formData.email} onChange={handleInputChange} onBlur={handleBlur} {...atributosErro('email')}
              className={estiloCampo}
              placeholder="seu@email.com"
            />
          </Campo>
        </div>

        <Campo
          id="observacoes"
          rotulo={<>Observações <span className="font-normal text-slate-500">(opcional)</span></>}
          erro={errosCampos.observacoes}
        >
          <textarea
            id="observacoes" name="observacoes" rows="3" maxLength={1000}
            value={formData.observacoes} onChange={handleInputChange} onBlur={handleBlur} {...atributosErro('observacoes')}
            className={`${estiloCampo} resize-none`}
            placeholder="Algum pedido especial?"
          />
        </Campo>

        <div>
          <label className="flex cursor-pointer items-start gap-3 text-sm leading-snug text-slate-600">
            <input
              type="checkbox" name="consentimento" required
              checked={formData.consentimento} onChange={handleInputChange} {...atributosErro('consentimento')}
              className="mt-0.5 size-4 shrink-0 accent-verde-casa"
            />
            <span>
              Concordo com o uso dos meus dados para tratar desta reserva, conforme a{' '}
              <a href={URL_POLITICA} target="_blank" rel="noopener" className="font-semibold text-verde-casa underline underline-offset-2">
                política de privacidade
              </a>
              .
            </span>
          </label>
          {errosCampos.consentimento && (
            <p id="consentimento-erro" className="mt-1.5 text-xs font-medium text-red-600">{errosCampos.consentimento}</p>
          )}
        </div>

        {CHAVE_TURNSTILE && <VerificacaoHumana key={tentativa} onToken={setTokenHumano} />}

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
