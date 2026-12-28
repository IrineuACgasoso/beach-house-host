const estiloCampo =
  'w-full rounded-xl border-0 bg-areia-clara px-3.5 py-3 text-sm text-slate-800 ring-1 ring-verde-casa/10 transition placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-onda-casa aria-invalid:ring-red-300 aria-invalid:bg-red-50/40';

/** Rótulo + campo + mensagem de erro ligados entre si. `as="textarea"` para textos longos. */
export default function Campo({ as: Tag = 'input', id, rotulo, erro, className = '', ...resto }) {
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-xs font-semibold text-slate-600">{rotulo}</label>
      <Tag
        id={id}
        name={id}
        className={`${estiloCampo} ${className}`}
        {...(erro ? { 'aria-invalid': true, 'aria-describedby': `${id}-erro` } : {})}
        {...resto}
      />
      {erro && <p id={`${id}-erro`} className="mt-1.5 text-xs font-medium text-red-600">{erro}</p>}
    </div>
  );
}
