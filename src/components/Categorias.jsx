import { useState } from "react"
import Icone from "./Icone"
import Vazio from "./Vazio"
import { SEM_CATEGORIA, infoCategoria } from "../utils/categorias"
import { brl } from "../utils/formatar"

// Rosca inclinada, com espessura (efeito 3D). O desenho usa círculos com pathLength=100,
// então cada fatia é só "quanto % do círculo" e "onde começa".
const CX = 150
const CY = 92
const R = 90
const LARGURA_ANEL = 30
const ESPESSURA = 18          // altura da "parede" da rosca
const INCLINACAO = 0.6       // 1 = vista de cima, menor = mais deitada
const PASSOS = 9              // camadas que formam a parede

function Fatias({ segmentos, ativo, animar, extra = false }) {
  return segmentos.map((s, i) => {
    const meio = ((s.inicio + s.porcentagem / 2) / 100) * Math.PI * 2 - Math.PI / 2
    const destaque = ativo === s.chave
    const dx = destaque ? Math.cos(meio) * 9 : 0
    const dy = destaque ? Math.sin(meio) * 9 : 0

    return (
      <circle
        key={s.chave}
        className={`rosca-fatia${destaque ? " ativa" : ""}${ativo && !destaque ? " apagada" : ""}`}
        cx={CX + dx}
        cy={CY + dy}
        r={R}
        fill="none"
        stroke={s.cor}
        strokeWidth={LARGURA_ANEL}
        pathLength="100"
        strokeDasharray={`${Math.max(s.porcentagem - (segmentos.length > 1 ? 0.35 : 0), 0.1)} 100`}
        strokeDashoffset={-s.inicio}
        transform={`rotate(-90 ${CX} ${CY})`}
        style={animar && !extra ? { animationDelay: `${i * 0.08}s` } : undefined}
      />
    )
  })
}

function Categorias({ gastosPorCategoria, totalGastos }) {

  const [ativo, setAtivo] = useState("")

  const lista = Object.entries(gastosPorCategoria)
    .sort((a, b) => b[1] - a[1])

  if (lista.length === 0) {
    return <Vazio icone="graficos">Nenhum gasto registrado ainda.</Vazio>
  }

  // Cria os segmentos do gráfico (o início de cada um é a soma dos anteriores)
  let acumulado = 0

  const segmentos = lista.map(([chave, valor]) => {
    const info = infoCategoria(chave) || SEM_CATEGORIA

    const porcentagem = (valor / totalGastos) * 100
    const inicio = acumulado

    acumulado += porcentagem

    return {
      chave,
      valor,
      porcentagem,
      inicio,
      cor: info.cor,
      nome: info.nome,
      icone: info.icone
    }
  })

  const escolhido = segmentos.find((s) => s.chave === ativo)

  return (
    <div className="categorias-dashboard">

      <div className="categorias-grafico-card">

        <div className="rosca3d">
          <svg
            viewBox="0 0 300 200"
            role="img"
            aria-label="Gráfico de gastos por categoria"
            onMouseLeave={() => setAtivo("")}
          >
            <ellipse className="rosca-sombra" cx={CX} cy={CY + ESPESSURA + 62} rx="118" ry="13" />

            <g transform={`translate(0 ${CY * (1 - INCLINACAO)}) scale(1 ${INCLINACAO})`}>
              {/* Parede (as camadas de baixo, escurecidas) */}
              <g className="rosca-parede">
                {Array.from({ length: PASSOS }, (_, k) => (
                  <g key={k} transform={`translate(0 ${((PASSOS - k) * ESPESSURA) / PASSOS / INCLINACAO})`}>
                    <Fatias segmentos={segmentos} ativo="" animar={false} extra />
                  </g>
                ))}
              </g>

              {/* Topo */}
              <g className="rosca-topo">
                <Fatias segmentos={segmentos} ativo={ativo} animar />
              </g>
            </g>

            {/* Brilho do topo */}
            <ellipse className="rosca-brilho" cx={CX} cy={CY - 2} rx={R + LARGURA_ANEL / 2 - 4} ry={(R + LARGURA_ANEL / 2 - 4) * INCLINACAO} />

            {/* Áreas de toque por fatia (o desenho em si tem a escala torta) */}
            <g className="rosca-alvos" transform={`translate(0 ${CY * (1 - INCLINACAO)}) scale(1 ${INCLINACAO})`}>
              {segmentos.map((s) => (
                <circle
                  key={s.chave}
                  cx={CX}
                  cy={CY}
                  r={R}
                  fill="none"
                  stroke="transparent"
                  strokeWidth={LARGURA_ANEL}
                  pathLength="100"
                  strokeDasharray={`${s.porcentagem} 100`}
                  strokeDashoffset={-s.inicio}
                  transform={`rotate(-90 ${CX} ${CY})`}
                  onMouseEnter={() => setAtivo(s.chave)}
                  onClick={() => setAtivo(ativo === s.chave ? "" : s.chave)}
                />
              ))}
            </g>
          </svg>

          <div className="grafico-centro" aria-live="polite">
            <span>{escolhido ? escolhido.nome : "Total"}</span>

            <strong>{brl(escolhido ? escolhido.valor : totalGastos)}</strong>

            {escolhido && <small>{escolhido.porcentagem.toFixed(1)}% dos gastos</small>}
          </div>
        </div>

        <div className="categorias-legenda">

          {segmentos.map((segmento) => (
            <div
              className={`legenda-item${ativo === segmento.chave ? " ativo" : ""}`}
              key={segmento.chave}
              tabIndex={0}
              onMouseEnter={() => setAtivo(segmento.chave)}
              onMouseLeave={() => setAtivo("")}
              onFocus={() => setAtivo(segmento.chave)}
              onBlur={() => setAtivo("")}
            >

              <div className="legenda-nome">
                <span
                  className="legenda-icone"
                  style={{ "--cor": segmento.cor }}
                >
                  <Icone nome={segmento.icone} tamanho={18} />
                </span>

                <span>
                  {segmento.nome}
                </span>
              </div>

              <div className="legenda-valores">
                <strong>
                  {brl(segmento.valor)}
                </strong>

                <span>
                  {segmento.porcentagem.toFixed(1)}%
                </span>
              </div>

            </div>
          ))}

        </div>

      </div>

    </div>
  )
}

export default Categorias
