import { useEffect, useRef } from "react"
import Icone from "./Icone"
import fundo from "../assets/login-fundo.svg"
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
      className="tela-intro tela-boas-vindas"
      style={{ backgroundImage: `url("${fundo}")` }}
      role="main"
      aria-labelledby="boas-titulo"
    >
      <span className="intro-brilho intro-brilho-1" aria-hidden="true" />
      <span className="intro-brilho intro-brilho-2" aria-hidden="true" />

      <div className="intro-centro">

        <span className="intro-logo" aria-hidden="true">
          <Icone nome="carteira" tamanho={34} />
        </span>

        <h1 id="boas-titulo" className="boas-titulo">
          <span className="intro-saudacao">{nome ? `${frase}, ${nome}.` : `${frase}.`}</span>
          <span className="intro-nome">{convidado ? "Você está no modo convidado" : "Bem-vindo de volta!"}</span>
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
