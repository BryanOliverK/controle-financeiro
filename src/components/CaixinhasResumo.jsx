// Início: as caixinhas com meta, uma barra fina para cada.
function CaixinhasResumo({ caixinhas, onAbrir }) {

  const lista = (caixinhas || [])
    .filter((c) => c.meta && Number(c.meta.valor) > 0)
    .slice(0, 3)

  if (lista.length === 0) {
    return null
  }

  return (
    <section className="cx-resumo">
      <div className="meta-topo">
        <h2>Caixinhas</h2>
        <button type="button" className="link-ver-todas" onClick={onAbrir}>Ver todas</button>
      </div>

      {lista.map((c) => {
        const pct = Math.max(0, Math.min(100, Math.round((c.saldo / c.meta.valor) * 100)))

        return (
          <div className="cx-linha" key={c.id}>
            <span>{c.nome}</span>
            <b className="valor-privado">{pct}%</b>
            <div className="cx-trilho" role="progressbar" aria-label={c.nome} aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct}>
              <i style={{ width: `${pct}%` }} />
            </div>
          </div>
        )
      })}
    </section>
  )
}

export default CaixinhasResumo
