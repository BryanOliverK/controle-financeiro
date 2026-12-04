import { useEffect, useRef } from "react"
import FundoEntrada from "./FundoEntrada"
import MarcaCedula from "./MarcaCedula"
import Letras from "./Letras"
import { saudacao } from "../utils/intro"

// Tela de "bem-vindo de volta": aparece quando o app abre com a pessoa já conectada,
// depois que os dados carregam. Ela escolhe entrar no app ou sair da conta.
// convidado: no modo convidado o segundo botão é "Criar conta" (sair apagaria os dados).
function TelaBoasVindas({ nome = "", convidado = false, onEntrar, onSair, onCriarConta }) {

  const entrar = useRef(null)
  const frase = saudacao()

  useEffect(() => {
    entrar.current?.focus()
  }, [])

  return (
    <div
      className="tela-intro entrada tela-boas-vindas"
      role="main"
      aria-labelledby="boas-titulo"
    >
      <FundoEntrada />

      <div className="intro-centro">

        <MarcaCedula />

        <h1 id="boas-titulo" className="boas-titulo">
          <span className="intro-saudacao">{nome ? `${frase}, ${nome}.` : `${frase}.`}</span>
          <span className="intro-nome"><Letras texto={convidado ? "Modo convidado" : "Bem-vindo de volta!"} atraso={0.9} passo={0.035} /></span>
        </h1>

        <p className="intro-frase">
          {convidado ? "Seus dados estão guardados só neste aparelho." : "Seus dados já estão carregados."}
        </p>

        <div className="boas-botoes">
          <button ref={entrar} type="button" className="boas-entrar" onClick={onEntrar}>
            Entrar no aplicativo
          </button>

          {convidado ? (
            <button type="button" className="boas-sair" onClick={onCriarConta}>
              Criar conta
            </button>
          ) : (
            <button type="button" className="boas-sair" onClick={onSair}>
              Sair da conta
            </button>
          )}
        </div>

      </div>
    </div>
  )
}

export default TelaBoasVindas
