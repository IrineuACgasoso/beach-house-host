import { formatarMoeda } from '../../../shared/precos.js';

function Linha({ rotulo, detalhe, valor }) {
  return (
    <div className="flex items-baseline justify-between gap-4">
      <dt className="text-slate-600">
        {rotulo}
        {detalhe && <span className="ml-1.5 text-xs text-slate-500">· {detalhe}</span>}
      </dt>
      <dd className="shrink-0 tabular-nums text-slate-700">{valor}</dd>
    </div>
  );
}

// Quebra de valores da estadia: diárias por temporada, hóspedes extras, limpeza e total.
export default function ResumoValores({ orcamento }) {
  const { linhas, hospedesExtras, taxaHospedesExtras, taxaLimpeza, total } = orcamento;

  return (
    <dl className="flex animate-fade-in flex-col gap-2.5 text-sm">
      {linhas.map((linha) => (
        <Linha
          key={`${linha.temporada}-${linha.valorNoite}`}
          rotulo={`${formatarMoeda(linha.valorNoite)} × ${linha.noites} ${linha.noites === 1 ? 'noite' : 'noites'}`}
          detalhe={linha.temporada}
          valor={formatarMoeda(linha.total)}
        />
      ))}
      {taxaHospedesExtras > 0 && (
        <Linha
          rotulo={`${hospedesExtras} ${hospedesExtras === 1 ? 'hóspede extra' : 'hóspedes extras'}`}
          valor={formatarMoeda(taxaHospedesExtras)}
        />
      )}
      {taxaLimpeza > 0 && <Linha rotulo="Taxa de limpeza" valor={formatarMoeda(taxaLimpeza)} />}

      <div className="mt-1 flex items-baseline justify-between gap-4 border-t border-verde-claro pt-3">
        <dt className="font-semibold text-verde-casa">Total</dt>
        <dd className="font-display text-xl font-medium tabular-nums text-verde-casa">{formatarMoeda(total)}</dd>
      </div>
    </dl>
  );
}
