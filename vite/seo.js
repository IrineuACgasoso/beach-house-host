// Plugin do Vite: preenche no build o que buscadores e prévias de link precisam
// (endereço do site, Schema.org, sitemap, robots) e adianta o download da foto de abertura e das fontes.
import { CASA } from '../shared/casa.js';
import { COMODIDADES, LOCALIZACAO, QUARTOS } from '../src/data/conteudo.js';
import { NUMERO_WHATSAPP } from '../src/features/contato/contato.js';

/** Endereço público do site, com a mesma regra dos links de e-mail (api/_lib/links.js). */
export function urlDoSite(env = process.env) {
  if (env.SITE_URL) return env.SITE_URL.replace(/\/+$/, '');
  return `https://${env.VERCEL_PROJECT_PRODUCTION_URL || 'beach-house-host.vercel.app'}`;
}

/** Schema.org VacationRental. Sem preço nem avaliações, e com o ponto aproximado do mapa. */
export function dadosEstruturados(site, imagens = []) {
  const horario = (hora) => `${hora}:00-03:00`;
  return {
    '@context': 'https://schema.org',
    '@type': 'VacationRental',
    additionalType: 'House',
    identifier: 'casa-210-maragogi',
    name: `${CASA.nome} Beach House`,
    description: `Casa de praia em Maragogi (AL) com piscina privativa, ${QUARTOS.length} quartos e capacidade para ${CASA.capacidade.maxHospedes} pessoas.`,
    url: `${site}/`,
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
      amenityFeature: COMODIDADES.flatMap(({ itens }) => itens).map(({ texto }) => ({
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

export default function seo() {
  const site = urlDoSite();
  return [
    {
      name: 'casa210:endereco',
      transformIndexHtml: { order: 'pre', handler: (html) => html.replaceAll('%SITE_URL%', site) },
    },
    {
      name: 'casa210:seo',
      apply: 'build',
      transformIndexHtml: {
        order: 'post',
        handler(_html, { bundle }) {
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
          const imagens = [...maiores.values()].map(({ fileName }) => fileName).sort();

          return [
            ...preloads,
            {
              tag: 'script',
              attrs: { type: 'application/ld+json' },
              children: JSON.stringify(dadosEstruturados(site, imagens)).replaceAll('<', '\\u003c'),
              injectTo: 'head',
            },
          ];
        },
      },
      generateBundle() {
        const urls = ['/', '/privacidade.html'].map((caminho) => `  <url><loc>${site}${caminho}</loc></url>`).join('\n');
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
