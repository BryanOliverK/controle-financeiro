import { describe, it, expect } from "vitest"
import { csvIR, limparIr, nomeIr, resumoIR } from "./ir"

const d = (a, m, dia) => new Date(a, m - 1, dia, 12).toISOString()
const tx = [
  { id: "1", tipo: "saida", valor: 200.1, descricao: "Consulta", categoria: "saude", data: d(2026, 3, 10), ir: "saude" },
  { id: "2", tipo: "saida", valor: 100.2, descricao: "Dentista", categoria: "saude", data: d(2026, 1, 5), ir: "saude" },
  { id: "3", tipo: "saida", valor: 900, descricao: "Faculdade", categoria: "educacao", data: d(2026, 2, 5), ir: "educacao" },
  { id: "4", tipo: "saida", valor: 50, descricao: "Mercado", categoria: "alimentacao", data: d(2026, 2, 6) },
  { id: "5", tipo: "saida", valor: 70, descricao: "Outro ano", categoria: "saude", data: d(2025, 2, 6), ir: "saude" },
  { id: "6", tipo: "entrada", valor: 3000, descricao: "Salário", categoria: "salario", data: d(2026, 2, 5), ir: "saude" },
  { id: "7", tipo: "saida", valor: 10, descricao: "Truque", categoria: "caixinha", data: d(2026, 2, 5), ir: "saude" },
  { id: "8", tipo: "saida", valor: 5, descricao: "Inválido", categoria: "x", data: d(2026, 2, 5), ir: "inventado" }
]

describe("limparIr / nomeIr", () => {
  it("aceita só tipos conhecidos", () => {
    expect(limparIr("saude")).toBe("saude")
    expect(limparIr("inventado")).toBe("")
    expect(limparIr(undefined)).toBe("")
    expect(limparIr(5)).toBe("")
  })
  it("dá o nome do tipo", () => {
    expect(nomeIr("educacao")).toBe("Educação")
    expect(nomeIr("x")).toBe("")
  })
})

describe("resumoIR", () => {
  const r = resumoIR(tx, 2026)

  it("soma só as saídas marcadas do ano, por tipo, sem erro de centavos", () => {
    expect(r.grupos.map((g) => g.id)).toEqual(["saude", "educacao"])
    expect(r.grupos[0].total).toBe(300.3)
    expect(r.totalDedutivel).toBe(1200.3)
    expect(r.quantidade).toBe(3)
  })
  it("lista os itens em ordem de data", () => {
    expect(r.grupos[0].itens.map((i) => i.descricao)).toEqual(["Dentista", "Consulta"])
  })
  it("ignora caixinha, outro ano, entrada marcada e tipo inválido", () => {
    expect(r.grupos[0].itens.length).toBe(2)
  })
  it("entradas do ano entram como rendimentos", () => {
    expect(r.rendimentos.total).toBe(3000)
    expect(r.rendimentos.porCategoria).toEqual([{ categoria: "salario", valor: 3000 }])
  })
  it("ano sem nada marcado", () => {
    const v = resumoIR(tx, 2020)
    expect(v.grupos).toEqual([])
    expect(v.totalDedutivel).toBe(0)
  })
})

describe("csvIR", () => {
  it("monta o CSV com cabeçalho e valores com vírgula", () => {
    const csv = csvIR(resumoIR(tx, 2026))
    expect(csv).toContain("Tipo;Data;Descrição;Valor")
    expect(csv).toContain('Saúde;05/01/2026;"Dentista";100,20')
  })
})
