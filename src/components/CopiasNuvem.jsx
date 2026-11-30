import { useState } from "react"
import Icone from "./Icone"

const quandoFoi = (ms) =>
  new Date(ms).toLocaleDateString("pt-BR", { day: "2-digit", month: "long", year: "numeric" })

// Cópias automáticas guardadas na nuvem (uma por mês) e histórico de alterações.
function CopiasNuvem({ copias, historico, descrever, podeReverter, onCriar, onRestaurar, onReverter }) {
  const [ocupado, setOcupado] = useState("")
  const [mostrarTodas, setMostrarTodas] = useState(false)

  async function executar(chave, funcao) {
    setOcupado(chave)

    try {
      await funcao()
    } finally {
      setOcupado("")
    }
  }

  const visiveis = mostrarTodas ? historico : historico.slice(0, 8)

  return (
    <>
      <section className="copias" aria-labelledby="copias-titulo">
        <div className="copias-topo">
          <div>
            <h3 id="copias-titulo">Cópias automáticas na nuvem</h3>
            <p>
              Uma cópia por mês é guardada sozinha (as 6 mais recentes). Restaurar
              traz de volta só o que estiver faltando: nada do que você tem é apagado.
            </p>
          </div>

          <button
            className="btn-exportar"
            onClick={() => executar("criar", onCriar)}
            disabled={ocupado !== "" || copias.erro === "regras"}
          >
            <Icone nome="subir" tamanho={16} />
            {ocupado === "criar" ? "Criando…" : "Criar cópia agora"}
          </button>
        </div>

        {copias.erro === "regras" && (
          <p className="copias-aviso" role="alert">
            Para ativar as cópias, publique as regras novas do Firestore (arquivo
            firestore.rules do projeto) no console do Firebase.
          </p>
        )}

        {copias.erro && copias.erro !== "regras" && (
          <p className="copias-aviso" role="alert">{copias.erro}</p>
        )}

        {!copias.erro && copias.carregando && copias.lista.length === 0 && (
          <p className="copias-vazio">Carregando…</p>
        )}

        {!copias.erro && !copias.carregando && copias.lista.length === 0 && (
          <p className="copias-vazio">Nenhuma cópia ainda. A primeira é criada sozinha.</p>
        )}

        {copias.lista.length > 0 && (
          <ul className="copias-lista">
            {copias.lista.map((b) => (
              <li key={b.id}>
                <div>
                  <strong>{quandoFoi(b.criadoEm)}</strong>
                  <span>{b.manual ? "Manual" : "Automática"} · {b.qtd} {b.qtd === 1 ? "transação" : "transações"}</span>
                </div>

                <button
                  className="btn-exportar"
                  onClick={() => executar(b.id, () => onRestaurar(b.id))}
                  disabled={ocupado !== ""}
                >
                  {ocupado === b.id ? "Restaurando…" : "Restaurar"}
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="copias" aria-labelledby="atividade-titulo">
        <div className="copias-topo">
          <div>
            <h3 id="atividade-titulo">Histórico de alterações</h3>
            <p>O que foi criado, editado ou excluído nos últimos 60 dias, em qualquer aparelho. Dá para desfazer edições e trazer de volta o que foi excluído.</p>
          </div>
        </div>

        {historico.length === 0 && (
          <p className="copias-vazio">Nada por aqui ainda. As próximas alterações aparecem nesta lista.</p>
        )}

        {historico.length > 0 && (
          <ul className="copias-lista atividade">
            {visiveis.map((e) => {
              const d = descrever(e)

              return (
                <li key={e.id}>
                  <div>
                    <strong>{d.titulo}</strong>
                    {d.detalhe && <span>{d.detalhe}</span>}
                    <span className="atividade-quando">
                      {new Date(e.t).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" })}
                    </span>
                  </div>

                  {podeReverter(e) && (
                    <button className="btn-exportar" onClick={() => onReverter(e)}>
                      {e.a === "excluiu" ? "Trazer de volta" : "Desfazer"}
                    </button>
                  )}
                </li>
              )
            })}
          </ul>
        )}

        {historico.length > 8 && (
          <button className="copias-mais" onClick={() => setMostrarTodas(!mostrarTodas)}>
            {mostrarTodas ? "Mostrar menos" : `Mostrar todas (${historico.length})`}
          </button>
        )}
      </section>
    </>
  )
}

export default CopiasNuvem
