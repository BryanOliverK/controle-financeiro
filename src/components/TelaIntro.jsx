import { useEffect, useRef, useState } from "react"
import FundoEntrada from "./FundoEntrada"
import MarcaCedula from "./MarcaCedula"
import Letras from "./Letras"
import { INTRO_MINIMA_MS, saudacao } from "../utils/intro"

const SAIDA_MS = 800

// Intro que aparece logo depois de entrar no app: logo animado, saudação com o nome,
// uma barrinha de progresso e, quando os dados chegam, uma saída suave para o app.
// pronto: os dados já chegaram. onLiberar: o app pode ser desenhado por baixo.
// onSaiu: a animação de saída terminou e a intro pode sair da tela.
function TelaIntro({ nome = "", pronto, onLiberar, onSaiu }) {

  const [tempoOk, setTempoOk] = useState(false)
  const [saindo, setSaindo] = useState(false)
  const [frase] = useState(() => saudacao())

  // Guarda as funções mais novas sem reiniciar os temporizadores
  const liberar = useRef(onLiberar)
  const sair = useRef(onSaiu)

  useEffect(() => {
    liberar.current = onLiberar
    sair.current = onSaiu
  })

  useEffect(() => {
    const timer = setTimeout(() => setTempoOk(true), INTRO_MINIMA_MS)
    return () => clearTimeout(timer)
  }, [])

  // Dados chegaram e o tempo mínimo passou: libera o app por baixo e começa a saída
  useEffect(() => {
    if (pronto && tempoOk && !saindo) {
      setSaindo(true)
      liberar.current?.()
    }
  }, [pronto, tempoOk, saindo])

  // Quando a saída termina, a intro pede para ser tirada da tela
  useEffect(() => {
    if (!saindo) {
      return undefined
    }

    const timer = setTimeout(() => sair.current?.(), SAIDA_MS)
    return () => clearTimeout(timer)
  }, [saindo])

  return (
    <div
      className={saindo ? "tela-intro entrada saindo" : "tela-intro entrada"}
      role="status"
      aria-live="polite"
    >
      <FundoEntrada />

      <div className="intro-centro">

        <MarcaCedula />

        {nome ? (
          <>
            <p className="intro-saudacao">{frase},</p>
            <h1 className="intro-nome"><Letras texto={nome} atraso={0.95} /></h1>
          </>
        ) : (
          <h1 className="intro-nome"><Letras texto="Bem-vindo!" atraso={0.95} /></h1>
        )}

        <p className="intro-frase">Suas finanças, em ordem.</p>

        <div className="intro-barra" role="progressbar" aria-label="Preparando seu painel" aria-valuemin={0} aria-valuemax={100}>
          <span className={pronto && tempoOk ? "intro-barra-cheia completa" : "intro-barra-cheia"} />
        </div>

        <p className="intro-estado">{pronto && tempoOk ? "Tudo pronto" : "Preparando seu painel…"}</p>

      </div>
    </div>
  )
}

export default TelaIntro
