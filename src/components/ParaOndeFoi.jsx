import { useEffect, useMemo, useState } from "react"
import Vazio from "./Vazio"
import { SEM_CATEGORIA, infoCategoria } from "../utils/categorias"
import { gastosPorCategoria } from "../utils/calculos"
import { brl, chaveMes } from "../utils/formatar"
import { resumoPorMes, rotuloMesCurto } from "../utils/comparacao"

const MAX_TIRAS = 7

// Linhas onduladas, a mesma textura da cédula, para dar acabamento às tiras
function Listras() {
  const d = useMemo(() => {
    let t = ""
    for (let y = 0; y < 240; y += 5) {
      t += `M0 ${y}`
      for (let x = 0; x <= 300; x += 6) t += `L${x} ${(y + Math.sin(x * 0.09 + y * 0.35) * 2.2).toFixed(1)}`
    }
    return t
  }, [])

  return (
    <svg className="tira-listras" viewBox="0 0 300 240" preserveAspectRatio="none" aria-hidden="true">
      <path d={d} fill="none" stroke="#fff" strokeWidth=".6" opacity=".3" />
    </svg>
  )
}

function mesAnterior(chave) {
  const [ano, mes] = chave.split("-").map(Number)
  return chaveMes(new Date(ano, mes - 2, 1))
}

// Junta o excedente em "Outros" para a cédula não virar uma peneira
function agrupar(gastos) {
  const lista = Object.entries(gastos)
    .map(([chave, valor]) => {
      const info = infoCategoria(chave) || SEM_CATEGORIA
      return { chave, nome: info.nome, cor: info.cor, valor }
    })
    .sort((a, b) => b.valor - a.valor)

  if (lista.length <= MAX_TIRAS) return lista

  const resto = lista.slice(MAX_TIRAS - 1)

  return [
    ...lista.slice(0, MAX_TIRAS - 1),
    { chave: "_resto", nome: "Outros", cor: SEM_CATEGORIA.cor, valor: resto.reduce((s, c) => s + c.valor, 0) }
  ]
}

function textoDelta(d) {
  if (d === null) return { texto: "novo", classe: "mudo" }
  const r = Math.round(d)
  if (Math.abs(r) <= 2) return { texto: `${r > 0 ? "+" : ""}${r}%`, classe: "mudo" }
  return { texto: `${r > 0 ? "+" : "−"}${Math.abs(r)}%`, classe: r > 0 ? "ruim" : "bom" }
}

// "Para onde foi o dinheiro": os gastos do mês como uma cédula cortada em tiras,
// o ranking por categoria (com a variação sobre o mês anterior) e os últimos 6 meses.
function ParaOndeFoi({ transacoes, transacoesDoMes, mes }) {

  const [ativo, setAtivo] = useState(0)

  // No celular as tiras são estreitas: só as maiores mostram o nome
  const [celular, setCelular] = useState(() => window.matchMedia("(max-width: 700px)").matches)

  useEffect(() => {
    const m = window.matchMedia("(max-width: 700px)")
    const mudou = () => setCelular(m.matches)
    m.addEventListener("change", mudou)
    return () => m.removeEventListener("change", mudou)
  }, [])

  const { gastos, totalGastos } = useMemo(() => gastosPorCategoria(transacoesDoMes), [transacoesDoMes])
  const lista = useMemo(() => agrupar(gastos), [gastos])

  const anteriores = useMemo(() => {
    if (mes === "todos") return null
    const antes = mesAnterior(mes)
    return gastosPorCategoria(transacoes.filter((t) => chaveMes(t.data) === antes)).gastos
  }, [transacoes, mes])

  const meses = useMemo(() => resumoPorMes(transacoes, 6), [transacoes])
  const maiorMes = Math.max(1, ...meses.flatMap((m) => [m.entradas, m.saidas]))
  const mesAtualChave = chaveMes(new Date())

  if (lista.length === 0) {
    return <Vazio icone="graficos">Nenhum gasto registrado ainda.</Vazio>
  }

  const maior = lista[0].valor
  const idx = Math.min(ativo, lista.length - 1)

  return (
    <>
      <div className="maco" role="list" aria-label="Gastos por categoria">
        {lista.map((c, i) => {
          const pc = (c.valor / totalGastos) * 100
          const estreita = pc < 11
          const minPc = celular ? 9 : 4
          const minNome = celular ? 20 : 4
          const minValor = celular ? 30 : 8
          const dica = `${c.nome}: ${brl(c.valor)}, ${Math.round(pc)}% do mês`

          return (
            <div
              key={c.chave}
              role="listitem"
              className={`tira-caixa${i === idx ? " alta" : ""}${i > lista.length / 2 ? " dica-direita" : ""}`}
              style={{ flex: `${c.valor} 1 0`, minWidth: 14 }}
            >
              <button
                type="button"
                className={`tira${estreita ? " estreita" : ""}`}
                style={{ background: c.cor }}
                onMouseEnter={() => setAtivo(i)}
                onFocus={() => setAtivo(i)}
                onClick={() => setAtivo(i)}
                aria-label={dica}
              >
                <Listras />
                <span className="tira-moldura" />
                {pc > minPc && <span className="tira-pc valor-privado">{Math.round(pc)}%</span>}
                {pc > minNome && (
                  <span className="tira-base">
                    <span className="tira-nome">{c.nome}</span>
                    {pc >= minValor && <span className="tira-valor valor-privado">{brl(c.valor)}</span>}
                  </span>
                )}
              </button>

              {i === idx && <span className="dica" role="status">{dica}</span>}
            </div>
          )
        })}
      </div>

      <div className="onde-corpo">
        <section className="rank">
          <h2>Gastos por categoria</h2>

          {lista.map((c) => {
            const d = anteriores ? textoDelta(anteriores[c.chave] ? ((c.valor - anteriores[c.chave]) / anteriores[c.chave]) * 100 : null) : null

            return (
              <div className="rank-linha" key={c.chave}>
                <i className="cor" style={{ background: c.cor }} />
                <span className="rank-nome">{c.nome}</span>
                <div className="rank-trilho"><i style={{ width: `${(c.valor / maior) * 100}%`, background: c.cor }} /></div>
                <span className="rank-valor valor-privado">{brl(c.valor)}</span>
                <span className={`rank-delta ${d ? d.classe : "mudo"}`}>{d ? d.texto : ""}</span>
              </div>
            )
          })}
        </section>

        <section className="cmp6">
          <h2>Entrou e saiu nos últimos 6 meses</h2>

          <div className="cmp6-colunas">
            {meses.map((m) => (
              <div className="cmp6-par" key={m.chave} title={`${rotuloMesCurto(m.chave)}: entrou ${brl(m.entradas)}, saiu ${brl(m.saidas)}`}>
                <i className="entrou" style={{ height: `${(m.entradas / maiorMes) * 100}%` }} />
                <i className="saiu" style={{ height: `${(m.saidas / maiorMes) * 100}%` }} />
              </div>
            ))}
          </div>

          <div className="cmp6-meses">
            {meses.map((m) => (
              <span key={m.chave} className={m.chave === mesAtualChave ? "atual" : ""}>{rotuloMesCurto(m.chave)}</span>
            ))}
          </div>

          <div className="cmp6-leg">
            <span><i className="entrou" />Entrou</span>
            <span><i className="saiu" />Saiu</span>
          </div>
        </section>
      </div>
    </>
  )
}

export default ParaOndeFoi
