// Links das seções da página (usados na barra de navegação e no rodapé).
export const LINKS_NAVEGACAO = [
  { href: '#espaco', rotulo: 'O Espaço' },
  { href: '#casa', rotulo: 'A Casa' },
  { href: '#convivencia', rotulo: 'Convivência' },
  { href: '#guia', rotulo: 'Guia Local' },
];

// O rodapé tem espaço para mais atalhos do que a barra de navegação.
export const LINKS_RODAPE = [
  ...LINKS_NAVEGACAO,
  { href: '#quartos', rotulo: 'Quartos' },
  { href: '#localizacao', rotulo: 'Localização' },
  { href: '#bom-saber', rotulo: 'Bom saber' },
  { href: '#duvidas', rotulo: 'Dúvidas' },
];
