import { describe, it, expect } from "vitest"
import {
  calcularSaldos, codigoValido, conviteVencido, dividirIgual, dividirPercentual, formatarCodigo, gerarCodigo,
  limparCodigo, limparLancamentos, montarAcerto, montarDespesa, sugerirAcertos, totaisPorMembro, totalGasto, planoDeSaida } from "./grupo"

const soma = (o) => Math.round(Object.values(o).reduce((s, v) => s + v * 100, 0)) / 100

describe("código de convite", () => {
  it("gera 8 caracteres válidos", () => {
    const c = gerarCodigo((n) => Uint8Array.from({ length: n }, (_, i) => i * 7))
    expect(c).toHaveLength(8)
    expect(codigoValido(c)).toBe(true)
    expect(codigoValido(gerarCodigo())).toBe(true)
  })

  it("limpa e formata o que a pessoa digita", () => {
    expect(limparCodigo(" k7m4-9qxp ")).toBe("K7M49QXP")
    expect(formatarCodigo("k7m49qxp")).toBe("K7M4-9QXP")
    expect(codigoValido("K7M4-9QXP")).toBe(true)
    expect(codigoValido("K7M4-9QX0")).toBe(false)
    expect(codigoValido("ABC")).toBe(false)
  })

  it("convite vence", () => {
    expect(conviteVencido({ expira: 1000 }, 2000)).toBe(true)
    expect(conviteVencido({ expira: 3000 }, 2000)).toBe(false)
    expect(conviteVencido(null)).toBe(true)
  })
})

describe("divisão", () => {
  it("igual: sobra de centavos vai para as primeiras", () => {
    expect(dividirIgual(100, ["a", "b", "c"])).toEqual({ a: 33.34, b: 33.33, c: 33.33 })
    expect(dividirIgual(10, ["a", "b"])).toEqual({ a: 5, b: 5 })
    expect(dividirIgual(0, ["a"])).toBe(null)
    expect(dividirIgual(10, [])).toBe(null)
  })

  it("percentual soma o valor exato", () => {
    const d = dividirPercentual(100, { a: 33.33, b: 33.33, c: 33.34 })
    expect(soma(d)).toBe(100)
    expect(dividirPercentual(200, { a: 70, b: 30 })).toEqual({ a: 140, b: 60 })
    expect(dividirPercentual(100, { a: 50, b: 40 })).toBe(null)
    expect(soma(dividirPercentual(0.1, { a: 50, b: 50 }))).toBe(0.1)
  })
})

describe("lançamentos", () => {
  const ms = ["a", "b"]

  it("despesa válida", () => {
    const d = montarDespesa({ id: "1", descricao: "  Mercado ", valor: 100, pagoPor: "a", divisao: { a: 50, b: 50 }, data: "2026-01-01" }, ms)
    expect(d.descricao).toBe("Mercado")
    expect(d.tipo).toBe("despesa")
  })

  it("rejeita divisão que não fecha, pessoa de fora e valor ruim", () => {
    expect(montarDespesa({ id: "1", descricao: "x", valor: 100, pagoPor: "a", divisao: { a: 50, b: 40 } }, ms)).toBe(null)
    expect(montarDespesa({ id: "1", descricao: "x", valor: 100, pagoPor: "z", divisao: { a: 100 } }, ms)).toBe(null)
    expect(montarDespesa({ id: "1", descricao: "x", valor: 100, pagoPor: "a", divisao: { z: 100 } }, ms)).toBe(null)
    expect(montarDespesa({ id: "1", descricao: "x", valor: -5, pagoPor: "a", divisao: { a: -5 } }, ms)).toBe(null)
    expect(montarDespesa({ id: "1", descricao: " ", valor: 5, pagoPor: "a", divisao: { a: 5 } }, ms)).toBe(null)
  })

  it("acerto válido", () => {
    expect(montarAcerto({ id: "1", de: "a", para: "b", valor: 10 }, ms).tipo).toBe("acerto")
    expect(montarAcerto({ id: "1", de: "a", para: "a", valor: 10 }, ms)).toBe(null)
    expect(montarAcerto({ id: "1", de: "a", para: "z", valor: 10 }, ms)).toBe(null)
  })

  it("limparLancamentos ignora lixo e ordena do mais novo", () => {
    const l = limparLancamentos([
      null, { id: 1 }, { id: "x", tipo: "despesa" },
      { id: "a", tipo: "despesa", descricao: "A", valor: 10, pagoPor: "u", divisao: { u: 10 }, data: "2026-01-01" },
      { id: "b", tipo: "acerto", de: "u", para: "v", valor: 5, data: "2026-02-01" }
    ])
    expect(l.map((x) => x.id)).toEqual(["b", "a"])
  })
})

describe("saldos", () => {
  const ms = ["a", "b", "c"]
  const despesas = [
    { tipo: "despesa", valor: 90, pagoPor: "a", divisao: { a: 30, b: 30, c: 30 } },
    { tipo: "despesa", valor: 30, pagoPor: "b", divisao: { a: 15, b: 15 } }
  ]

  it("quem pagou recebe, quem consumiu deve", () => {
    expect(calcularSaldos(despesas, ms)).toEqual({ a: 45, b: -15, c: -30 })
  })

  it("a soma dos saldos é sempre zero", () => {
    expect(soma(calcularSaldos(despesas, ms))).toBe(0)
  })

  it("acerto zera a dívida", () => {
    const com = [...despesas, { tipo: "acerto", de: "c", para: "a", valor: 30 }]
    expect(calcularSaldos(com, ms)).toEqual({ a: 15, b: -15, c: 0 })
  })

  it("sugestão de acertos quita todo mundo", () => {
    const passos = sugerirAcertos(calcularSaldos(despesas, ms))
    expect(passos).toEqual([{ de: "c", para: "a", valor: 30 }, { de: "b", para: "a", valor: 15 }])
    const acertos = passos.map((p, i) => ({ id: String(i), tipo: "acerto", ...p }))
    const final = calcularSaldos([...despesas, ...acertos], ms)
    expect(Object.values(final).every((v) => v === 0)).toBe(true)
  })

  it("sem dívida, sem sugestões", () => {
    expect(sugerirAcertos({ a: 0, b: 0 })).toEqual([])
  })

  it("totais por membro e total gasto", () => {
    const t = totaisPorMembro(despesas, ms)
    expect(t.pago).toEqual({ a: 90, b: 30, c: 0 })
    expect(t.parte).toEqual({ a: 45, b: 45, c: 30 })
    expect(totalGasto([...despesas, { tipo: "acerto", valor: 500 }])).toBe(120)
  })
})

describe("planoDeSaida (excluir conta)", () => {
  it("apaga o grupo só quando é o último membro e o criador", () => {
    expect(planoDeSaida({ uids: ["a"], uid: "a", criador: "a" })).toBe("excluir")
    expect(planoDeSaida({ uids: [], uid: "a", criador: "a" })).toBe("excluir")
  })

  it("sai sem apagar quando sobra mais gente ou não é o criador", () => {
    expect(planoDeSaida({ uids: ["a", "b"], uid: "a", criador: "a" })).toBe("sair")
    expect(planoDeSaida({ uids: ["a"], uid: "a", criador: "b" })).toBe("sair")
  })
})
