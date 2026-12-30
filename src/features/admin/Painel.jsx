import { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, Loader2, Lock, LogOut, RotateCcw } from 'lucide-react';
import icone from '../../assets/iconecasa210.png?w=128&format=webp';
import Aviso from '../../ui/Aviso';
import Botao from '../../ui/Botao';
import BloquearDatas from './BloquearDatas';
import CartaoReserva from './CartaoReserva';
import Entrar from './Entrar';
import ListaBloqueios from './ListaBloqueios';
import { buscarAgenda, desbloquear, sair } from './painelService';
import { noitesPorDia, textoBloqueio } from './situacoes';

const EM_ABERTO = ['pendente', 'aguardando_sinal'];

function Secao({ titulo, itens, vazio, children }) {
  return (
    <section>
      <h2 className="mb-4 flex items-baseline gap-2 font-display text-2xl font-medium text-verde-casa">
        {titulo} <span className="font-sans text-sm font-semibold text-areia-escura">{itens.length}</span>
      </h2>
      {itens.length ? children : <p className="text-sm text-slate-600">{vazio}</p>}
    </section>
  );
}

export default function Painel() {
  const [agenda, setAgenda] = useState(null);
  const [tela, setTela] = useState('carregando'); // carregando | entrar | erro | pronta
  const [mensagem, setMensagem] = useState(null); // { texto, tipo }
  const [versao, setVersao] = useState(0); // incrementar busca a agenda de novo

  useEffect(() => {
    let ativo = true;
    buscarAgenda()
      .then((dados) => {
        if (!ativo) return;
        setAgenda(dados);
        setTela('pronta');
      })
      .catch((erro) => {
        if (!ativo) return;
        setTela(erro.status === 401 ? 'entrar' : 'erro');
        setMensagem({ tipo: 'erro', texto: erro.message });
      });
    return () => { ativo = false; };
  }, [versao]);

  // Ao voltar para a aba (por exemplo, depois de responder a um pedido), a lista se atualiza.
  useEffect(() => {
    const aoVoltar = () => { if (!document.hidden) setVersao((v) => v + 1); };
    document.addEventListener('visibilitychange', aoVoltar);
    return () => document.removeEventListener('visibilitychange', aoVoltar);
  }, []);

  const noites = useMemo(() => noitesPorDia(agenda?.itens ?? []), [agenda]);
  const recarregar = () => setVersao((v) => v + 1);

  // A mensagem fica no topo da página; no celular, os botões ficam bem abaixo dela.
  const mostrar = (tipo, texto) => {
    setMensagem({ tipo, texto });
    window.scrollTo({ top: 0 });
  };

  const concluir = (texto) => {
    mostrar('sucesso', texto);
    recarregar();
  };

  /** Sessão vencida volta para a senha. @returns true se o erro já foi tratado */
  const tratarErro = (erro) => {
    if (erro.status === 401) {
      setAgenda(null);
      setTela('entrar');
      return true;
    }
    recarregar(); // a agenda pode ter mudado em outro aparelho
    return false;
  };

  const liberar = async (item) => {
    try {
      await desbloquear(item.id);
      concluir(`${textoBloqueio(item)}: datas liberadas.`);
    } catch (erro) {
      if (!tratarErro(erro)) mostrar('erro', erro.message);
    }
  };

  const encerrar = async () => {
    try {
      await sair();
      setAgenda(null);
      setTela('entrar');
    } catch (erro) {
      setMensagem({ tipo: 'erro', texto: erro.message });
    }
  };

  if (tela === 'entrar') {
    return <Entrar onEntrar={() => { setMensagem(null); setTela('carregando'); recarregar(); }} />;
  }

  // Um erro ao atualizar não apaga a lista que já estava na tela.
  if (!agenda) {
    return (
      <main className="grid min-h-dvh place-items-center px-5">
        {tela === 'erro' ? (
          <div className="flex max-w-sm flex-col items-center gap-4">
            <Aviso tipo="erro">{mensagem?.texto}</Aviso>
            <Botao onClick={() => { setTela('carregando'); recarregar(); }}><RotateCcw className="size-4" /> Tentar de novo</Botao>
          </div>
        ) : (
          <p role="status" className="flex items-center gap-3 text-sm font-medium text-slate-600">
            <Loader2 className="size-6 animate-spin text-onda-casa" /> Abrindo a agenda...
          </p>
        )}
      </main>
    );
  }

  const { itens, hoje, limite } = agenda;
  const emAberto = itens.filter(({ tipo }) => EM_ABERTO.includes(tipo));
  const bloqueios = itens.filter(({ tipo }) => tipo === 'bloqueio');
  const estadias = itens.filter((item) => !emAberto.includes(item) && !bloqueios.includes(item));

  return (
    <div className="mx-auto max-w-7xl px-5 pb-16 pt-5 sm:px-8">
      <header className="flex items-center justify-between gap-3 rounded-full bg-areia-clara/90 p-2 shadow-suave ring-1 ring-verde-casa/10">
        <div className="flex items-center gap-3">
          <img src={icone} alt="" width="128" height="128" className="size-10 rounded-full bg-white ring-1 ring-verde-casa/10" />
          <h1 className="font-display text-lg font-semibold leading-tight text-verde-casa">Painel da casa</h1>
        </div>
        <div className="flex gap-2">
          <Botao tamanho="pequeno" href="#calendario" className="lg:hidden"><Lock className="size-4" /> Fechar datas</Botao>
          <Botao tamanho="pequeno" variante="claro" onClick={encerrar} aria-label="Sair">
            <LogOut className="size-4" /> <span className="hidden sm:inline">Sair</span>
          </Botao>
        </div>
      </header>

      <div role="status" className="mt-6 empty:hidden">
        {mensagem?.tipo === 'sucesso' && (
          <p className="flex animate-fade-up items-center gap-3 rounded-2xl bg-verde-claro px-4 py-3 text-sm font-medium text-verde-casa ring-1 ring-verde-casa/10">
            <CheckCircle2 className="size-4 shrink-0" /> {mensagem.texto}
          </p>
        )}
      </div>
      {mensagem?.tipo === 'erro' && <div className="mt-6"><Aviso tipo="erro">{mensagem.texto}</Aviso></div>}

      <main className="mt-8 grid items-start gap-10 lg:grid-cols-[minmax(0,1fr)_26rem]">
        <div className="flex flex-col gap-10">
          {emAberto.length > 0 && (
            <Secao titulo="Pedidos em aberto" itens={emAberto}>
              <ul className="flex flex-col gap-4">{emAberto.map((item) => <CartaoReserva key={item.id} item={item} hoje={hoje} />)}</ul>
            </Secao>
          )}
          <Secao titulo="Próximas reservas" itens={estadias} vazio="Nenhuma reserva confirmada de hoje em diante.">
            <ul className="flex flex-col gap-4">{estadias.map((item) => <CartaoReserva key={item.id} item={item} hoje={hoje} />)}</ul>
          </Secao>
          <Secao titulo="Datas bloqueadas" itens={bloqueios} vazio="Nenhuma data bloqueada por você.">
            <ListaBloqueios itens={bloqueios} onLiberar={liberar} />
          </Secao>
        </div>
        <BloquearDatas hoje={hoje} limite={limite} noites={noites} onBloqueado={concluir} onErro={tratarErro} />
      </main>
    </div>
  );
}
