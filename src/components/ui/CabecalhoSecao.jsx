// Cabeçalho padrão das seções: sobretítulo + título serifado + descrição opcional.
export default function CabecalhoSecao({ sobretitulo, titulo, descricao, claro = false, className = '' }) {
  return (
    <div className={`flex flex-col gap-3 ${className}`}>
      {sobretitulo && (
        <span
          className={`inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.2em] ${
            claro ? 'text-areia-casa' : 'text-onda-escura'
          }`}
        >
          <span className={`h-px w-6 ${claro ? 'bg-areia-casa' : 'bg-onda-casa'}`} />
          {sobretitulo}
        </span>
      )}
      <h2
        className={`font-display text-3xl sm:text-4xl font-medium tracking-tight text-balance ${
          claro ? 'text-white' : 'text-verde-casa'
        }`}
      >
        {titulo}
      </h2>
      {descricao && (
        <p className={`max-w-2xl text-[15px] leading-relaxed ${claro ? 'text-white/75' : 'text-slate-600'}`}>
          {descricao}
        </p>
      )}
    </div>
  );
}
