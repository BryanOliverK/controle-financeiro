import { infoCategoria, nomeCategoria, SEM_CATEGORIA } from "../utils/categorias"
import { brl } from "../utils/formatar"

// Uma linha do Início, como num recibo: quadradinho da categoria, descrição,
// pontilhado e o valor. "grupos" vem de agruparPorData ([[rótulo, lista], ...]).
function Recibo({ grupos }) {

  function rotulo(texto) {
    const t = texto.toLowerCase()
    return t.charAt(0).toUpperCase() + t.slice(1)
  }

  return grupos.map(([dia, lista]) => (
    <div className="recibo-dia" key={dia}>
      <h3>{rotulo(dia)}</h3>

      {lista.map((t) => {
        const info = infoCategoria(t.categoria) || SEM_CATEGORIA
        const entrada = t.tipo === "entrada"

        return (
          <div className="recibo-linha" key={t.id}>
            <i className="cor" style={{ background: entrada ? "var(--entrada)" : info.cor }} />
            <span className="recibo-nome">
              {t.descricao}
              {t.categoria && <small>{nomeCategoria(t.categoria)}</small>}
            </span>
            <i className="pontos" />
            <span className={`recibo-valor valor-privado ${entrada ? "jade" : "rubi"}`}>
              {entrada ? "+" : "−"}{brl(t.valor)}
            </span>
          </div>
        )
      })}
    </div>
  ))
}

export default Recibo
