import { describe, expect, it } from "vitest"
import { ESTILO_MENU_PADRAO, ESTILOS_MENU, limparEstiloMenu, posicoesMenu } from "./menu"

describe("limparEstiloMenu", () => {
  it("aceita os estilos conhecidos", () => {
    for (const e of ESTILOS_MENU) {
      expect(limparEstiloMenu(e.id)).toBe(e.id)
    }
  })

  it("lixo vira o padrão", () => {
    expect(limparEstiloMenu("outro")).toBe(ESTILO_MENU_PADRAO)
    expect(limparEstiloMenu(null)).toBe(ESTILO_MENU_PADRAO)
    expect(limparEstiloMenu(undefined)).toBe(ESTILO_MENU_PADRAO)
    expect(limparEstiloMenu(3)).toBe(ESTILO_MENU_PADRAO)
    expect(limparEstiloMenu("")).toBe(ESTILO_MENU_PADRAO)
  })
})

describe("posicoesMenu", () => {
  const abas = [
    { id: "a" }, { id: "b" }, { id: "nova", destaque: true }, { id: "c" }
  ]

  it("o destaque fica por último (k = 0) e os outros sobem na ordem", () => {
    const p = posicoesMenu(abas)
    expect(p.nova.k).toBe(0)
    expect(p.c.k).toBe(1)
    expect(p.b.k).toBe(2)
    expect(p.a.k).toBe(3)
  })

  it("a primeira opção não desvia e as outras formam a curva", () => {
    const p = posicoesMenu(abas)
    expect(p.nova.dx).toBe(0)
    expect(p.a.dx > p.c.dx).toBe(true)
  })

  it("sem destaque também funciona, e lista vazia dá objeto vazio", () => {
    expect(posicoesMenu([{ id: "x" }, { id: "y" }]).y.k).toBe(0)
    expect(posicoesMenu([])).toEqual({})
  })

  it("o desvio nunca passa de 46px", () => {
    const muitas = Array.from({ length: 20 }, (_, i) => ({ id: "t" + i }))
    const todos = Object.values(posicoesMenu(muitas))
    expect(todos.every((x) => x.dx >= 0 && x.dx <= 46)).toBe(true)
  })
})
