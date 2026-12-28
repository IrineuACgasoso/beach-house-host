// Fotos da casa em um só lugar (galeria e cartões dos quartos usam os mesmos arquivos).
// Para trocar ou acrescentar uma foto, basta colocar o arquivo original em src/assets/galeria:
// o build gera as versões WebP em vários tamanhos e a miniatura borrada (vite-imagetools).
const tamanhos = import.meta.glob('../assets/galeria/*.{png,jpg,jpeg}', {
  eager: true,
  import: 'default',
  query: { w: '320;640;960;1600', format: 'webp', quality: '72', as: 'img' },
});
const borradas = import.meta.glob('../assets/galeria/*.{png,jpg,jpeg}', {
  eager: true,
  import: 'default',
  query: { w: '16', format: 'webp', quality: '40', inline: '' },
});

// A chave é o nome do arquivo sem extensão: pool.jpg -> FOTOS_POR_ID.pool
export const FOTOS_POR_ID = Object.fromEntries(
  Object.entries(tamanhos).map(([caminho, { src, srcset, w, h }]) => [
    caminho.split('/').pop().replace(/\.\w+$/, ''),
    { src, srcset, largura: w, altura: h, borrada: borradas[caminho] },
  ])
);
