import { useEffect, useState } from "react"
import Icone from "./Icone"
import FundoEntrada from "./FundoEntrada"
import MarcaCedula from "./MarcaCedula"

const ETAPAS = ["Verificando seu login", "Sincronizando seus dados"]

// Quanto da barra fica cheia em cada etapa (a 2ª só termina quando os dados chegam)
const PROGRESSO = [30, 75]

const SEGUNDOS_ATE_AVISO = 8

// Tela mostrada enquanto o app confere o login e baixa os dados da nuvem.
// etapa: 0 = verificando login, 1 = sincronizando dados.
function TelaCarregando({ etapa = 0, modoEscuro, erro = "", nome = "" }) {

  const [demorando, setDemorando] = useState(false)
  const [largura, setLargura] = useState(0)

  const alvo = PROGRESSO[etapa] ?? 100

  // Passou do normal: avisa que ainda está tentando
  useEffect(() => {
    const timer = setTimeout(() => setDemorando(true), SEGUNDOS_ATE_AVISO * 1000)
    return () => clearTimeout(timer)
  }, [])

  // A barra cresce até o alvo da etapa (começa em 0 para animar na entrada)
  useEffect(() => {
    const quadro = requestAnimationFrame(() => setLargura(alvo))
    return () => cancelAnimationFrame(quadro)
  }, [alvo])

  return (
    <div
      className={modoEscuro ? "tela-carregando modo-escuro" : "tela-carregando"}
      role="status"
      aria-live="polite"
    >
      <FundoEntrada />

      {/* Silhueta do app enquanto os dados chegam (só aparece na sincronização) */}
      {etapa === 1 && !erro && (
        <div className="esqueleto" aria-hidden="true">
          <div className="esqueleto-menu">
            {[0, 1, 2, 3, 4, 5].map((i) => <span key={i} className="esq-bloco esq-item" />)}
          </div>

          <div className="esqueleto-conteudo">
            <span className="esq-bloco esq-titulo" />
            <span className="esq-bloco esq-hero" />
            <div className="esqueleto-duplo">
              <span className="esq-bloco esq-card" />
              <span className="esq-bloco esq-card" />
            </div>
            {[0, 1, 2].map((i) => <span key={i} className="esq-bloco esq-linha" />)}
          </div>
        </div>
      )}

      <div className="carregando-card">

        <MarcaCedula tamanho={72} />

        <h1>Controle Financeiro</h1>

        {nome && etapa === 1 && !erro && <p className="carregando-ola">Olá, {nome}!</p>}

        <div
          className="carregando-barra"
          role="progressbar"
          aria-label="Progresso do carregamento"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={alvo}
        >
          <div className="carregando-progresso" style={{ width: `${largura}%` }} />
        </div>

        <ul className="carregando-etapas">
          {ETAPAS.map((nome, indice) => {
            const estado = indice < etapa ? "feita" : indice === etapa ? "atual" : ""

            return (
              <li key={nome} className={estado}>
                <span className="carregando-marca" aria-hidden="true">
                  {estado === "feita" && <Icone nome="check" tamanho={12} />}
                </span>
                {nome}
              </li>
            )
          })}
        </ul>

        {erro && (
          <div className="carregando-erro" role="alert">
            <p>{erro}</p>
            <button onClick={() => window.location.reload()}>Tentar de novo</button>
          </div>
        )}

        {!erro && (
          <p className="carregando-dica">
            {demorando
              ? "Está demorando mais que o normal. Confira sua conexão e se algum bloqueador de anúncios está ativo para este site."
              : "Só um instante, estamos buscando seus dados."}
          </p>
        )}

      </div>
    </div>
  )
}

export default TelaCarregando
