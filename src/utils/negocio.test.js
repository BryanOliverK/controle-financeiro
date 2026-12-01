import { describe, it, expect } from "vitest"
import {
  avisosDoNegocio, clientesUsados, faturamentoDoAno, limparCliente, limparNegocio,
  lucroPorMes, perfilDe, proximoDas, rankingClientes, statusMei, totaisDoAno
} from "./negocio"

const t = (o) => ({ id: Math.random().toString(36), descricao: "x", valor: 100, tipo: "entrada", categoria: "n_vendas", perfil: "negocio", data: "2026-03-10T12:00:00", ...o })

describe("perfil e limpeza", () => {
  it("sem campo é pessoal", () => {
    expect(perfilDe({})).toBe("pessoal")
    expect(perfilDe({ perfil: "negocio" })).toBe("negocio")
    expect(perfilDe({ perfil: "outro" })).toBe("pessoal")
  })

  it("limparCliente tira espaços e corta em 40", () => {
    expect(limparCliente("  Ana   Silva ")).toBe("Ana Silva")
    expect(limparCliente("a".repeat(60))).toHaveLength(40)
    expect(limparCliente(5)).toBe("")
  })

  it("limparNegocio aplica padrões", () => {
    expect(limparNegocio(null)).toEqual({ limiteMei: 81000, dasValor: 0, dasDia: 20, nome: "" })
    expect(limparNegocio({ limiteMei: "90000,5", dasValor: "75.9", dasDia: 40 })).toEqual({ limiteMei: 90000.5, dasValor: 75.9, dasDia: 20, nome: "" })
    expect(limparNegocio({ limiteMei: -3, dasDia: 15 })).toEqual({ limiteMei: 81000, dasValor: 0, dasDia: 15, nome: "" })
  })
})

describe("faturamento e limite", () => {
  const lista = [
    t({ valor: 1000 }),
    t({ valor: 500, data: "2025-12-31T12:00:00" }),
    t({ valor: 200, tipo: "saida" }),
    t({ valor: 999, perfil: undefined }),
    t({ valor: 50, oculta: true }),
    t({ valor: 70, categoria: "caixinha" })
  ]

  it("soma só entradas do negócio no ano", () => {
    expect(faturamentoDoAno(lista, 2026)).toBe(1000)
    expect(faturamentoDoAno(lista, 2025)).toBe(500)
  })

  it("statusMei: ok, atenção e estourou", () => {
    expect(statusMei(10000, 81000).situacao).toBe("ok")
    expect(statusMei(64800, 81000).situacao).toBe("atencao")
    expect(statusMei(81000, 81000).situacao).toBe("atencao")
    const s = statusMei(85000, 81000)
    expect(s.situacao).toBe("estourou")
    expect(s.excedente).toBe(4000)
    expect(s.restante).toBe(0)
  })
})

describe("clientes e lucro", () => {
  const lista = [
    t({ valor: 300, cliente: "Ana" }),
    t({ valor: 200, cliente: "ana" }),
    t({ valor: 400, cliente: "Bia" }),
    t({ valor: 90 }),
    t({ valor: 10, cliente: "Ana", data: "2026-04-01T12:00:00" }),
    t({ valor: 80, tipo: "saida", categoria: "n_fornecedores" })
  ]

  it("ranking junta maiúsculas e põe sem cliente no fim", () => {
    const r = rankingClientes(lista, 2026)
    expect(r.map((x) => x.cliente)).toEqual(["Ana", "Bia", "Sem cliente"])
    expect([r[0].total, r[0].qtd]).toEqual([510, 3])
    expect(rankingClientes(lista, 2026, 4)).toEqual([{ cliente: "Ana", total: 10, qtd: 1 }])
  })

  it("clientesUsados ordena por frequência", () => {
    expect(clientesUsados(lista)).toEqual(["Ana", "Bia"])
  })

  it("lucroPorMes tem 12 linhas e calcula receita - custos", () => {
    const l = lucroPorMes(lista, 2026)
    expect(l).toHaveLength(12)
    expect([l[2].receita, l[2].custos, l[2].lucro]).toEqual([990, 80, 910])
    expect(l[3].lucro).toBe(10)
    expect(totaisDoAno(l)).toEqual({ receita: 1000, custos: 80, lucro: 920 })
  })
})

describe("DAS e avisos", () => {
  it("proximoDas no mesmo mês, no próximo e dia 31 em mês curto", () => {
    expect(proximoDas(20, new Date(2026, 2, 10)).dias).toBe(10)
    const p = proximoDas(5, new Date(2026, 2, 10))
    expect(p.chave).toBe("2026-04")
    expect(proximoDas(31, new Date(2026, 1, 10)).data.getDate()).toBe(28)
  })

  it("sem dados do negócio não avisa nada", () => {
    expect(avisosDoNegocio([], { dasValor: 0 }, new Date(2026, 2, 18))).toEqual([])
  })

  it("avisa DAS perto do vencimento e limite do MEI", () => {
    const lista = [t({ valor: 70000 })]
    const a = avisosDoNegocio(lista, { dasValor: 75, dasDia: 20 }, new Date(2026, 2, 18))
    expect(a.map((x) => x.id).sort()).toEqual(["das-2026-03", "mei-perto-2026"])
    const b = avisosDoNegocio([t({ valor: 90000 })], { dasDia: 20 }, new Date(2026, 2, 1))
    expect(b.map((x) => x.id)).toEqual(["mei-estourou-2026"])
  })
})
