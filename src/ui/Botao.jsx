const VARIANTES = {
  primario: 'bg-verde-casa text-white hover:bg-verde-escuro',
  areia: 'bg-areia-casa text-verde-escuro hover:bg-white',
  vidro: 'bg-white/10 text-white ring-1 ring-white/25 hover:bg-white/20',
  claro: 'bg-white text-verde-casa shadow-suave ring-1 ring-verde-casa/10 hover:ring-verde-casa/30',
};

const TAMANHOS = {
  pequeno: 'rounded-full px-4 py-2.5 text-sm sm:px-5',
  medio: 'rounded-full px-5 py-3 text-sm',
  grande: 'rounded-full px-6 py-3.5 text-sm',
  bloco: 'w-full rounded-2xl py-4', // ação principal de um cartão, na largura toda
};

/**
 * Botão padrão do site. Com `href` vira um link; `externo` abre em outra aba.
 * O className serve para posição e sombra, não para trocar cor ou tamanho.
 */
export default function Botao({
  variante = 'primario', tamanho = 'medio', href, externo = false, className = '', ...resto
}) {
  const classes = `inline-flex shrink-0 items-center justify-center gap-2 font-semibold transition disabled:opacity-70 ${VARIANTES[variante]} ${TAMANHOS[tamanho]} ${className}`;
  if (!href) return <button type="button" className={classes} {...resto} />;
  return <a href={href} className={classes} {...(externo ? { target: '_blank', rel: 'noopener noreferrer' } : {})} {...resto} />;
}
