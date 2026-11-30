import { describe, it, expect } from "vitest"
import { dadosDoPeriodo } from "./periodo"

const d = (a, m, dia) => new Date(a, m - 1, dia, 12).toISOString()
const tx = [
  { id: "1", tipo: "entrada", valor: 1000, descricao: "Salário", categoria: "salario", data: d(2026, 11, 5) },
  { id: "2", tipo: "saida", valor: 300.1, descricao: "Mercado", categoria: "alimentacao", data: d(2026, 11, 8) },
  { id: "3", tipo: "saida", valor: 100.2, descricao: "Cinema", categoria: "lazer", data: d(2026, 11, 3) },
  { id: "4", tipo: "saida", valor: 500, descricao: "Guardou", categoria: "caixinha", data: d(2026, 11, 9) },
  { id: "5", tipo: "saida", valor: 50, descricao: "Outro mês", categoria: "lazer", data: d(2026, 10, 9) }
]

describe("dadosDoPeriodo", () => {
  it("fecha um mês, sem contar caixinha", () => {
    const r = dadosDoPeriodo(tx, 2026, 11)
    expect(r.resumo.entradas).toBe(1000)
    expect(r.resumo.saidas).toBe(400.3)
    expect(r.resumo.saldo).toBe(599.7)
    expect(r.transacoes.length).toBe(4)
  })
  it("ordena as transações por data", () => {
    expect(dadosDoPeriodo(tx, 2026, 11).transacoes.map((t) => t.id)).toEqual(["3", "1", "2", "4"])
  })
  it("categorias da maior para a menor, com porcentagem", () => {
    const c = dadosDoPeriodo(tx, 2026, 11).categorias
    expect(c.map((x) => x.categoria)).toEqual(["alimentacao", "lazer"])
    expect(Math.round(c[0].porcentagem)).toBe(75)
  })
  it("ano inteiro junta todos os meses", () => {
    const r = dadosDoPeriodo(tx, 2026, null)
    expect(r.resumo.saidas).toBe(450.3)
  })
  it("taxa de poupança e período vazio", () => {
    expect(Math.round(dadosDoPeriodo(tx, 2026, 11).resumo.taxaPoupanca)).toBe(60)
    const v = dadosDoPeriodo(tx, 2020, null)
    expect(v.resumo.taxaPoupanca).toBe(null)
    expect(v.transacoes).toEqual([])
  })
})
