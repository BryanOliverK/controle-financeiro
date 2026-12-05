import { brl } from "../utils/formatar"
import { statusMeta } from "../utils/metaGeral"
import Convite from "./Convite"

// Resumo da meta geral do mês no Início (só aparece se houver meta).
function MetaCartao({ gasto, meta, onAjustar }) {

  const status = statusMeta(gasto, meta)

  if (!status) {
    return (
      <Convite
        icone="alvo"
        titulo="Meta de gastos do mês"
        texto="Defina quanto quer gastar no mês e acompanhe aqui, com aviso antes de estourar."
        acao="Definir meta"
        onAcao={onAjustar}
      />
    )
  }

  const pct = Math.min(100, status.porcentagem)

  return (
    <section className={`meta-cartao ${status.nivel}`}>

      <div className="meta-topo">
        <h2>Meta de gastos do mês</h2>

        <button type="button" className="link-ver-todas" onClick={onAjustar}>
          Ajustar
        </button>
      </div>

      <p className="meta-pct valor-privado">{Math.floor(status.porcentagem)}%</p>

      <div
        className="meta-tiras"
        role="progressbar"
        aria-label="Meta de gastos do mês"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(pct)}
      >
        <i style={{ width: `${pct}%` }} />
      </div>

      <small className="meta-situacao">
        {status.nivel === "estourado"
          ? <>Passou <b className="valor-privado">{brl(-status.restante)}</b> da meta de {brl(meta)}</>
          : <>Faltam <b className="valor-privado">{brl(status.restante)}</b> para os {brl(meta)}</>}
      </small>

    </section>
  )
}

export default MetaCartao
