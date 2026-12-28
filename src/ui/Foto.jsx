/**
 * Foto da casa em tamanho adequado à tela, com uma versão borrada enquanto carrega.
 *   foto: item de FOTOS_POR_ID · sizes: largura que a foto ocupa na tela (como no atributo HTML)
 */
export default function Foto({ foto, alt, sizes, className, loading = 'lazy', ...resto }) {
  return (
    <img
      loading={loading}
      sizes={sizes}
      srcSet={foto.srcset}
      src={foto.src}
      width={foto.largura}
      height={foto.altura}
      alt={alt}
      className={className}
      style={{ background: `center / cover no-repeat url("${foto.borrada}")` }}
      {...resto}
    />
  );
}
