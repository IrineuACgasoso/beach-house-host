import { useIdioma } from '../../i18n/IdiomaContext';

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
  const { t, comum, moeda, temporada } = useIdioma();

  return (
    <dl className="flex animate-fade-in flex-col gap-2.5 text-sm">
      {linhas.map((linha) => (
        <Linha
          key={`${linha.temporada}-${linha.valorNoite}`}
          rotulo={`${moeda(linha.valorNoite)} × ${comum.noites(linha.noites)}`}
          detalhe={temporada(linha.temporada)}
          valor={moeda(linha.total)}
        />
      ))}
      {taxaHospedesExtras > 0 && (
        <Linha
          rotulo={comum.hospedesExtras(hospedesExtras)}
          valor={moeda(taxaHospedesExtras)}
        />
      )}
      {taxaLimpeza > 0 && <Linha rotulo={comum.taxaLimpeza} valor={moeda(taxaLimpeza)} />}

      <div className="mt-1 flex items-baseline justify-between gap-4 border-t border-verde-claro pt-3">
        <dt className="font-semibold text-verde-casa first-letter:uppercase">{t.reserva.total}</dt>
        <dd className="font-display text-xl font-medium tabular-nums text-verde-casa">{moeda(total)}</dd>
      </div>
    </dl>
  );
}
