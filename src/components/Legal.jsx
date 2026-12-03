import { useEffect, useRef, useState } from "react"
import { ATUALIZADO_EM, PRIVACIDADE, TERMOS } from "../utils/legal"

// Abre por link: #privacidade ou #termos (funciona no login, no Perfil e em qualquer lugar).
const ABAS = [
  { id: "termos", nome: "Termos de uso", secoes: TERMOS },
  { id: "privacidade", nome: "Privacidade", secoes: PRIVACIDADE }
]

export function lerHash() {
  const h = (typeof window !== "undefined" ? window.location.hash : "").replace("#", "").toLowerCase()
  return h === "termos" || h === "privacidade" ? h : ""
}

function Legal() {
  const [aba, setAba] = useState(lerHash)
  const [escuro, setEscuro] = useState(false)
  const voltar = useRef(null)
  const origem = useRef(null)

  useEffect(() => {
    const ouvir = () => setAba(lerHash())
    window.addEventListener("hashchange", ouvir)
    return () => window.removeEventListener("hashchange", ouvir)
  }, [])

  useEffect(() => {
    if (!aba) return undefined

    origem.current = document.activeElement
    setEscuro(Boolean(document.querySelector(".modo-escuro")))
    voltar.current?.focus()

    const anterior = document.body.style.overflow
    document.body.style.overflow = "hidden"

    const aoTeclar = (e) => { if (e.key === "Escape") fechar() }
    window.addEventListener("keydown", aoTeclar)

    return () => {
      window.removeEventListener("keydown", aoTeclar)
      document.body.style.overflow = anterior
      origem.current?.focus?.()
    }
  }, [Boolean(aba)]) // eslint-disable-line react-hooks/exhaustive-deps

  function fechar() {
    try {
      window.history.replaceState(null, "", window.location.pathname + window.location.search)
    } catch { /* sem histórico */ }
    setAba("")
  }

  function trocar(id) {
    try {
      window.history.replaceState(null, "", `#${id}`)
    } catch { /* sem histórico */ }
    setAba(id)
  }

  if (!aba) return null

  const atual = ABAS.find((a) => a.id === aba) || ABAS[0]

  return (
    <div className={escuro ? "legal-fundo modo-escuro" : "legal-fundo"} role="dialog" aria-modal="true" aria-label={atual.nome}>
      <div className="legal-janela">
        <header className="legal-topo">
          <button ref={voltar} type="button" className="legal-voltar" onClick={fechar}>
            <span aria-hidden="true">←</span>
            Voltar
          </button>

          <div className="legal-abas" role="tablist">
            {ABAS.map((a) => (
              <button
                key={a.id}
                type="button"
                role="tab"
                aria-selected={a.id === atual.id}
                className={a.id === atual.id ? "ativo" : ""}
                onClick={() => trocar(a.id)}
              >
                {a.nome}
              </button>
            ))}
          </div>
        </header>

        <article className="legal-corpo" key={atual.id}>
          <h1>{atual.nome}</h1>
          <p className="legal-data">Atualizado em {ATUALIZADO_EM}</p>

          {atual.secoes.map((s) => (
            <section key={s.titulo}>
              <h2>{s.titulo}</h2>
              {s.texto.map((t, i) => <p key={i}>{t}</p>)}
              {s.lista && <ul>{s.lista.map((l, i) => <li key={i}>{l}</li>)}</ul>}
              {s.depois && s.depois.map((t, i) => <p key={`d${i}`}>{t}</p>)}
            </section>
          ))}
        </article>
      </div>
    </div>
  )
}

export default Legal
