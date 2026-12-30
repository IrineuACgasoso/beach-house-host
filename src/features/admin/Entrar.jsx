import { useState } from 'react';
import { Loader2, LogIn } from 'lucide-react';
import icone from '../../assets/iconecasa210.png?w=128&format=webp';
import Aviso from '../../ui/Aviso';
import Botao from '../../ui/Botao';
import Campo from '../../ui/Campo';
import Cartao from '../../ui/Cartao';
import { entrar } from './painelService';

export default function Entrar({ onEntrar }) {
  const [senha, setSenha] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState(null);

  const enviar = async (evento) => {
    evento.preventDefault();
    setErro(null);
    setEnviando(true);
    try {
      await entrar(senha);
      onEntrar();
    } catch (falha) {
      setErro(falha.message);
      setEnviando(false);
    }
  };

  return (
    <main className="grid min-h-dvh place-items-center px-5 py-10">
      <Cartao className="w-full max-w-sm animate-fade-up p-7 shadow-elevada sm:p-8">
        <img src={icone} alt="" width="128" height="128" className="size-14 rounded-full ring-1 ring-verde-casa/10" />
        <h1 className="mt-5 font-display text-3xl font-medium text-verde-casa">Painel da casa</h1>
        <p className="mt-1 text-sm text-slate-600">Área de quem administra a Casa 210.</p>
        <form onSubmit={enviar} className="mt-6 flex flex-col gap-4">
          <Campo
            id="senha" rotulo="Senha" type="password" required autoComplete="current-password"
            value={senha} onChange={({ target }) => setSenha(target.value)}
          />
          {erro && <Aviso tipo="erro">{erro}</Aviso>}
          <Botao type="submit" tamanho="bloco" disabled={enviando}>
            {enviando ? <Loader2 className="size-5 animate-spin" /> : <LogIn className="size-5" />}
            Entrar
          </Botao>
        </form>
      </Cartao>
    </main>
  );
}
