import Icone from "./Icone"

// Cartão de convite: aparece no lugar de um bloco que ainda não tem dados (conta nova).
function Convite({ icone, titulo, texto, acao, onAcao, principal = false, linhas = false, rotulo }) {
  return (
    <section className="convite" aria-label={rotulo || titulo}>
      <span className="convite-icone" aria-hidden="true">
        <Icone nome={icone} tamanho={20} />
      </span>

      <div className="convite-corpo">
        <h2>{titulo}</h2>
        <p>{texto}</p>

        <button type="button" className={principal ? "convite-botao principal" : "convite-botao"} onClick={onAcao}>
          {acao}
        </button>

        {linhas && (
          <div className="convite-linhas" aria-hidden="true">
            <i style={{ width: "86%" }} />
            <i style={{ width: "58%" }} />
          </div>
        )}
      </div>
    </section>
  )
}

export default Convite
