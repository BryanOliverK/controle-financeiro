import { describe, expect, it } from "vitest"
import { ESTILO_MENU_PADRAO, ESTILOS_MENU, dividirBarra, limitesDaRoda, limparEstiloMenu, posicaoRoda, posicoesMenu, prenderRoda } from "./menu"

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

describe("dividirBarra", () => {
  const abas = [
    { id: "inicio" }, { id: "transacoes" }, { id: "graficos" }, { id: "caixinhas" },
    { id: "contas" }, { id: "avisos" }, { id: "nova", destaque: true }, { id: "perfil" }
  ]

  it("separa a barra (2 + destaque + 1) do que vai para o Mais", () => {
    const d = dividirBarra(abas)
    expect(d.esquerda.map((a) => a.id)).toEqual(["inicio", "transacoes"])
    expect(d.centro.id).toBe("nova")
    expect(d.direita.map((a) => a.id)).toEqual(["graficos"])
    expect(d.mais.map((a) => a.id)).toEqual(["caixinhas", "contas", "avisos", "perfil"])
  })

  it("nenhuma tela some: barra + Mais = todas", () => {
    const d = dividirBarra(abas)
    const total = d.esquerda.length + (d.centro ? 1 : 0) + d.direita.length + d.mais.length
    expect(total).toBe(abas.length)
  })

  it("se faltar uma tela da barra ou o destaque, não quebra", () => {
    const d = dividirBarra([{ id: "inicio" }, { id: "perfil" }])
    expect(d.esquerda.map((a) => a.id)).toEqual(["inicio"])
    expect(d.centro).toBe(null)
    expect(d.direita).toEqual([])
    expect(d.mais.map((a) => a.id)).toEqual(["perfil"])
  })

  it("lista vazia", () => {
    expect(dividirBarra([])).toEqual({ esquerda: [], centro: null, direita: [], mais: [] })
  })
})

describe("roda do menu", () => {
  it("o centro tem o maior desvio e o arco diminui para as pontas", () => {
    const c = posicaoRoda(5, 5)
    const a = posicaoRoda(4, 5)
    const b = posicaoRoda(3, 5)
    expect(c.opacidade).toBe(1)
    expect(c.dx > a.dx && a.dx > b.dx).toBe(true)
    expect(posicaoRoda(6, 5).dx).toBe(a.dx)
  })

  it("só 5 aparecem inteiras; as de fora somem", () => {
    expect(posicaoRoda(5 + 2, 5).clicavel).toBe(true)
    expect(posicaoRoda(5 + 3, 5).clicavel).toBe(false)
    expect(posicaoRoda(5 + 4, 5).opacidade).toBe(0)
  })

  it("a posição de cima para baixo segue a ordem", () => {
    expect(posicaoRoda(1, 2).y < posicaoRoda(2, 2).y).toBe(true)
    expect(posicaoRoda(2, 2).y).toBe(116)
  })

  it("a roda não sai da lista", () => {
    expect(prenderRoda(0, 10)).toBe(2)
    expect(prenderRoda(99, 10)).toBe(7)
    expect(prenderRoda(3.4, 10)).toBe(3.4)
    expect(limitesDaRoda(4)).toEqual({ min: 1.5, max: 1.5 })
  })
})
