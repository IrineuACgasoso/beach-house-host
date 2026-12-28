
import { useRef, useState } from 'react';
import { track } from '@vercel/analytics';
import { ArrowLeft, Loader2, Send } from 'lucide-react';
import { enviarSolicitacaoReserva } from './agendaService';
import { CHAVE_TURNSTILE } from './turnstile';
import { formatarTelefone } from '../../../shared/telefone.js';
import { validarContato } from '../../../shared/validacao.js';
import { URL_POLITICA } from '../../../shared/privacidade.js';
import { useReserva } from './ReservaContext';
import { useToast } from '../../ui/ToastContext';
import Aviso from '../../ui/Aviso';
import Botao from '../../ui/Botao';
import Campo from '../../ui/Campo';
import PedidoEnviado from './PedidoEnviado';
import ResumoEstadia from './ResumoEstadia';
import VerificacaoHumana from './VerificacaoHumana';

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

  if (enviado) {
    return <PedidoEnviado email={formData.email.trim()} emailEnviado={enviado.emailEnviado} onConcluir={onConcluir} />;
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
          <span className="text-xs font-semibold uppercase tracking-[0.2em] text-onda-escura">Quase lá</span>
          <h3 className="font-display text-2xl font-medium leading-tight text-verde-casa">Seus dados</h3>
        </div>
      </div>

      <ResumoEstadia />

      <form ref={formRef} onSubmit={handleSubmit} noValidate className="relative flex flex-col gap-4">
        {/* Honeypot anti-robô: fora da tela, fora do tab e ignorado por leitores de tela */}
        <div aria-hidden="true" className="absolute -left-[9999px] size-px overflow-hidden">
          <label htmlFor="website">Não preencha este campo</label>
          <input
            id="website" type="text" name="website" tabIndex={-1} autoComplete="off"
            value={formData.website} onChange={handleInputChange}
          />
        </div>

        <Campo
          id="nome" rotulo="Nome completo" erro={errosCampos.nome}
          type="text" required minLength={2} maxLength={100} autoComplete="name"
          value={formData.nome} onChange={handleInputChange} onBlur={handleBlur}
          placeholder="Ex: João da Silva"
        />

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Campo
            id="telefone" rotulo="WhatsApp" erro={errosCampos.telefone}
            type="tel" required autoComplete="tel" inputMode="tel" maxLength={20}
            value={formData.telefone} onChange={handleTelefone} onBlur={handleBlur}
            placeholder="(00) 00000-0000"
          />
          <Campo
            id="email" rotulo="E-mail" erro={errosCampos.email}
            type="email" required maxLength={254} autoComplete="email"
            value={formData.email} onChange={handleInputChange} onBlur={handleBlur}
            placeholder="seu@email.com"
          />
        </div>

        <Campo
          as="textarea" id="observacoes" erro={errosCampos.observacoes}
          rotulo={<>Observações <span className="font-normal text-slate-500">(opcional)</span></>}
          rows="3" maxLength={1000} className="resize-none"
          value={formData.observacoes} onChange={handleInputChange} onBlur={handleBlur}
          placeholder="Algum pedido especial?"
        />

        <div>
          <label className="flex cursor-pointer items-start gap-3 text-sm leading-snug text-slate-600">
            <input
              type="checkbox" name="consentimento" required
              checked={formData.consentimento} onChange={handleInputChange}
              {...(errosCampos.consentimento ? { 'aria-invalid': true, 'aria-describedby': 'consentimento-erro' } : {})}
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

        {erroGeral && <Aviso tipo="erro">{erroGeral}</Aviso>}

        <Botao type="submit" tamanho="bloco" disabled={carregando} className="mt-1 shadow-lg shadow-verde-casa/25">
          {carregando ? <Loader2 className="size-5 animate-spin" /> : <Send className="size-5" />}
          {carregando ? 'Enviando...' : 'Solicitar reserva'}
        </Botao>
      </form>
    </div>
  );
}
