/** Superfície branca arredondada das seções. `as` troca a tag (ex.: "li", "dl"). */
export default function Cartao({ as: Tag = 'div', className = '', ...resto }) {
  return <Tag className={`rounded-3xl bg-white shadow-suave ring-1 ring-verde-casa/5 ${className}`} {...resto} />;
}
