import { useState } from "react"
import { estaInstalado, passosDeInstalacao, plataformaDe } from "../utils/instalacao"

// Bloco do Perfil: instalar o app no celular ou no computador.
function InstalarApp({ podeInstalar, onInstalar }) {
  const [instalado] = useState(() => estaInstalado())
  const [mostrarPassos, setMostrarPassos] = useState(false)
  const plataforma = plataformaDe(navigator.userAgent, navigator.maxTouchPoints)

  return (
    <div className="perfil-bloco instalar-app">
      <h3>Instalar o app</h3>

      {instalado ? (
        <p className="perfil-nota">Pronto: você já está usando o app instalado neste aparelho.</p>
      ) : (
        <>
          <p className="perfil-nota">
            Fica com ícone na tela inicial, abre em tela cheia e abre mesmo sem internet. Seus dados continuam na sua conta.
          </p>

          {podeInstalar && (
            <button type="button" className="instalar-botao" onClick={onInstalar}>
              Instalar agora
            </button>
          )}

          <button
            type="button"
            className="instalar-link"
            aria-expanded={mostrarPassos || !podeInstalar}
            onClick={() => setMostrarPassos(!mostrarPassos)}
          >
            {podeInstalar ? "Ver o passo a passo" : "Como instalar neste aparelho"}
          </button>

          {(mostrarPassos || !podeInstalar) && (
            <ol className="instalar-passos">
              {passosDeInstalacao(plataforma).map((p) => <li key={p}>{p}</li>)}
            </ol>
          )}
        </>
      )}
    </div>
  )
}

export default InstalarApp
