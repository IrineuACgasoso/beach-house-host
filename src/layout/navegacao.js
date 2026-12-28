// Links das seções da página. O texto de cada um está em `nav`, nos arquivos de src/i18n.
export const LINKS_NAVEGACAO = [
  { href: '#espaco', chave: 'espaco' },
  { href: '#casa', chave: 'casa' },
  { href: '#convivencia', chave: 'convivencia' },
  { href: '#guia', chave: 'guia' },
];

// O rodapé tem espaço para mais atalhos do que a barra de navegação.
export const LINKS_RODAPE = [
  ...LINKS_NAVEGACAO,
  { href: '#quartos', chave: 'quartos' },
  { href: '#localizacao', chave: 'localizacao' },
  { href: '#bom-saber', chave: 'bomSaber' },
  { href: '#duvidas', chave: 'duvidas' },
];
