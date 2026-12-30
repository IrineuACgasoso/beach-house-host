// Plugin do Vite: preenche no build o que buscadores e prévias de link precisam, nos três idiomas
// (endereço do site, Schema.org, sitemap, robots) e adianta o download da foto de abertura e das fontes.
import { CASA } from '../shared/casa.js';
import { COMODIDADES, LOCALIZACAO, QUARTOS } from '../src/data/conteudo.js';
import { NUMERO_WHATSAPP } from '../src/features/contato/contato.js';
import { META } from '../src/i18n/meta.js';
import { caminhoDoIdioma, IDIOMA_PADRAO, IDIOMAS, LOCALES, localizar } from '../shared/idiomas.js';

/** Endereço público do site, com a mesma regra dos links de e-mail (api/_lib/links.js). */
export function urlDoSite(env = process.env) {
  if (env.SITE_URL) return env.SITE_URL.replace(/\/+$/, '');
  return `https://${env.VERCEL_PROJECT_PRODUCTION_URL || 'beach-house-host.vercel.app'}`;
}

/** Schema.org VacationRental. Sem preço nem avaliações, e com o ponto aproximado do mapa. */
export function dadosEstruturados(site, imagens = [], idioma = IDIOMA_PADRAO) {
  const horario = (hora) => `${hora}:00-03:00`;
  return {
    '@context': 'https://schema.org',
    '@type': 'VacationRental',
    additionalType: 'House',
    identifier: 'casa-210-maragogi',
    name: `${CASA.nome} Beach House`,
    description: META[idioma].descricao,
    url: site + caminhoDoIdioma(idioma),
    image: [`${site}/og.jpg`, ...imagens.map((arquivo) => `${site}/${arquivo}`)],
    telephone: `+${NUMERO_WHATSAPP}`,
    address: { '@type': 'PostalAddress', addressLocality: 'Maragogi', addressRegion: 'AL', addressCountry: 'BR' },
    latitude: LOCALIZACAO.latitude,
    longitude: LOCALIZACAO.longitude,
    checkinTime: horario(CASA.horarios.checkIn),
    checkoutTime: horario(CASA.horarios.checkOut),
    containsPlace: {
      '@type': 'Accommodation',
      additionalType: 'EntirePlace',
      occupancy: { '@type': 'QuantitativeValue', maxValue: CASA.capacidade.maxHospedes, value: CASA.capacidade.maxHospedes },
      numberOfBedrooms: QUARTOS.length,
      amenityFeature: localizar(COMODIDADES, idioma).flatMap(({ itens }) => itens).map(({ texto }) => ({
        '@type': 'LocationFeatureSpecification', name: texto, value: true,
      })),
    },
  };
}

const PRE_CARREGAR = [
  { nome: 'maragogi-bg.webp', attrs: { as: 'image', type: 'image/webp', fetchpriority: 'high' } },
  { nome: 'plus-jakarta-sans-latin-wght-normal.woff2', attrs: { as: 'font', type: 'font/woff2', crossorigin: '' } },
  { nome: 'fraunces-latin-opsz-normal.woff2', attrs: { as: 'font', type: 'font/woff2', crossorigin: '' } },
];

/** Troca os marcadores %TITULO%, %DESCRICAO%… de index.html pelos textos do idioma. */
const preencher = (html, { titulo, descricao, ogTitulo, ogDescricao, ogFoto, ogLocale }) =>
  html
    .replaceAll('%TITULO%', titulo)
    .replaceAll('%DESCRICAO%', descricao)
    .replaceAll('%OG_TITULO%', ogTitulo)
    .replaceAll('%OG_DESCRICAO%', ogDescricao)
    .replaceAll('%OG_FOTO%', ogFoto)
    .replaceAll('%OG_LOCALE%', ogLocale);

/** Página pronta de um idioma, a partir do index.html do build (ainda com os marcadores). */
export function paginaDoIdioma(html, idioma, { site, imagens }) {
  const caminho = caminhoDoIdioma(idioma);
  const jsonLd = JSON.stringify(dadosEstruturados(site, imagens, idioma)).replaceAll('<', '\\u003c');
  return preencher(html, META[idioma])
    .replace('<html lang="pt-BR">', `<html lang="${LOCALES[idioma]}">`)
    .replace(`<link rel="canonical" href="${site}/"`, `<link rel="canonical" href="${site}${caminho}"`)
    .replace(`<meta property="og:url" content="${site}/"`, `<meta property="og:url" content="${site}${caminho}"`)
    .replace('</head>', () => `  <script type="application/ld+json">${jsonLd}</script>\n  </head>`);
}

export default function seo() {
  const site = urlDoSite();
  let imagens = [];
  return [
    {
      name: 'casa210:endereco',
      transformIndexHtml: { order: 'pre', handler: (html) => html.replaceAll('%SITE_URL%', site) },
    },
    {
      name: 'casa210:textos',
      apply: 'serve', // no desenvolvimento, a página usa sempre os textos em português
      transformIndexHtml: (html) => preencher(html, META[IDIOMA_PADRAO]),
    },
    {
      name: 'casa210:seo',
      enforce: 'post', // depois de o Vite montar o index.html
      apply: 'build',
      transformIndexHtml: {
        order: 'post',
        handler(_html, { bundle, path }) {
          if (path !== '/index.html') return []; // o painel da casa não precisa disso
          const arquivos = Object.values(bundle).filter(({ type }) => type === 'asset');

          const preloads = PRE_CARREGAR.map(({ nome, attrs }) => {
            const arquivo = arquivos.find(({ names }) => names.includes(nome));
            if (!arquivo) throw new Error(`[seo] ${nome} não está no build: atualize PRE_CARREGAR em vite/seo.js`);
            return { tag: 'link', attrs: { rel: 'preload', href: `/${arquivo.fileName}`, ...attrs }, injectTo: 'head-prepend' };
          });

          // A maior versão de cada foto da galeria.
          const maiores = new Map();
          for (const arquivo of arquivos) {
            const original = arquivo.originalFileNames.find((nome) => nome.includes('assets/galeria/'));
            if (original && !(maiores.get(original)?.source.length >= arquivo.source.length)) maiores.set(original, arquivo);
          }
          imagens = [...maiores.values()].map(({ fileName }) => fileName).sort();

          return preloads;
        },
      },
      generateBundle(_opcoes, bundle) {
        const pagina = bundle['index.html'];
        if (!pagina) throw new Error('[seo] index.html não está no build');
        const modelo = String(pagina.source);
        for (const idioma of IDIOMAS) {
          const html = paginaDoIdioma(modelo, idioma, { site, imagens });
          if (idioma === IDIOMA_PADRAO) pagina.source = html;
          else this.emitFile({ type: 'asset', fileName: `${idioma}/index.html`, source: html });
        }

        const caminhos = [...IDIOMAS.map(caminhoDoIdioma), '/privacidade.html', '/privacidade-en.html', '/privacidade-es.html'];
        const urls = caminhos.map((caminho) => `  <url><loc>${site}${caminho}</loc></url>`).join('\n');
        this.emitFile({
          type: 'asset',
          fileName: 'sitemap.xml',
          source: `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`,
        });
        this.emitFile({
          type: 'asset',
          fileName: 'robots.txt',
          source: `User-agent: *\nDisallow: /api/\n\nSitemap: ${site}/sitemap.xml\n`,
        });
      },
    },
  ];
}
