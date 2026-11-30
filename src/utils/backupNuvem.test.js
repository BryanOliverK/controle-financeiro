import { describe, it, expect } from "vitest"
import { backupManualAtrasado, chaveMesDe, idsParaApagar, limparListaBackups, precisaBackup, serializar } from "./backupNuvem"

const dia = (a, m, d) => new Date(a, m - 1, d, 12).getTime()

describe("precisaBackup", () => {
  it("cria quando não há cópia neste mês", () => {
    expect(precisaBackup([{ id: "x", criadoEm: dia(2026, 10, 20) }], dia(2026, 11, 2), 10)).toBe(true)
    expect(precisaBackup([], dia(2026, 11, 2), 10)).toBe(true)
  })
  it("não cria se já existe uma deste mês", () => {
    expect(precisaBackup([{ id: "x", criadoEm: dia(2026, 11, 1) }], dia(2026, 11, 29), 10)).toBe(false)
  })
  it("não cria sem lançamentos", () => {
    expect(precisaBackup([], dia(2026, 11, 2), 0)).toBe(false)
  })
})

describe("idsParaApagar", () => {
  it("mantém as mais novas", () => {
    const lista = Array.from({ length: 8 }, (_, i) => ({ id: "b" + i, criadoEm: i + 1 }))
    expect(idsParaApagar(lista, 6)).toEqual(["b1", "b0"])
    expect(idsParaApagar(lista.slice(0, 3), 6)).toEqual([])
  })
})

describe("limparListaBackups", () => {
  it("ignora itens ruins e ordena do mais novo", () => {
    const r = limparListaBackups([{ id: "a", criadoEm: 1 }, { id: "b", criadoEm: 5, qtd: 3, manual: true }, { criadoEm: 9 }, null])
    expect(r.map((b) => b.id)).toEqual(["b", "a"])
    expect(r[0].qtd).toBe(3)
    expect(r[0].manual).toBe(true)
    expect(limparListaBackups(null)).toEqual([])
  })
})

describe("serializar", () => {
  it("devolve texto ou null se passar do limite", () => {
    expect(serializar({ a: 1 })).toBe('{"a":1}')
    expect(serializar({ a: "x".repeat(950000) })).toBe(null)
  })
})

describe("backupManualAtrasado", () => {
  it("avisa depois de um mês ou se nunca baixou", () => {
    const agora = dia(2026, 11, 29)
    expect(backupManualAtrasado(dia(2026, 11, 1), agora, 20)).toBe(false)
    expect(backupManualAtrasado(dia(2026, 9, 1), agora, 20)).toBe(true)
    expect(backupManualAtrasado(NaN, agora, 20)).toBe(true)
  })
  it("não incomoda quem quase não usou", () => {
    expect(backupManualAtrasado(NaN, dia(2026, 11, 29), 2)).toBe(false)
  })
  it("chaveMesDe", () => {
    expect(chaveMesDe(dia(2026, 3, 5))).toBe("2026-03")
  })
})
