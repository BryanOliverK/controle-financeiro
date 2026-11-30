import { describe, it, expect } from "vitest"
import { consumirPedido, deveSair, limparAparelhos, nomeDoAparelho, pedirSaida, pedirSaidaDosOutros, registrar, removerAparelho, ultimoAcessoTexto } from "./aparelhos"

const dia = 24 * 3600 * 1000

describe("nomeDoAparelho", () => {
  it("reconhece navegador e sistema", () => {
    expect(nomeDoAparelho("Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120 Safari/537.36")).toBe("Chrome no Windows")
    expect(nomeDoAparelho("Mozilla/5.0 (Windows NT 10.0) Chrome/120 Safari/537.36 Edg/120")).toBe("Edge no Windows")
    expect(nomeDoAparelho("Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit Version/17 Mobile Safari/604")).toBe("Safari no iPhone")
    expect(nomeDoAparelho("Mozilla/5.0 (Linux; Android 14; Pixel 8) Chrome/120 Mobile Safari/537.36")).toBe("Chrome no Android")
    expect(nomeDoAparelho("Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) Gecko/20100101 Firefox/120.0")).toBe("Firefox no Mac")
  })
  it("não quebra sem informação", () => {
    expect(nomeDoAparelho("")).toBe("Navegador no computador")
    expect(nomeDoAparelho(undefined)).toBe("Navegador no computador")
  })
})

describe("registrar", () => {
  it("adiciona este aparelho", () => {
    const r = registrar([], { id: "a", nome: "Chrome no Windows", agora: 1000 })
    expect(r).toEqual([{ id: "a", nome: "Chrome no Windows", ultimo: 1000 }])
  })
  it("atualiza o último acesso e mantém o pedido de saída", () => {
    const r = registrar([{ id: "a", nome: "x", ultimo: 10, sairEm: 50 }], { id: "a", nome: "Novo", agora: 1000 })
    expect(r[0].ultimo).toBe(1000)
    expect(r[0].nome).toBe("Novo")
    expect(r[0].sairEm).toBe(50)
  })
  it("tira quem não aparece há mais de 90 dias", () => {
    const agora = 200 * dia
    const r = registrar([{ id: "velho", nome: "x", ultimo: 10 * dia }, { id: "ok", nome: "y", ultimo: 150 * dia }], { id: "a", nome: "n", agora })
    expect(r.map((a) => a.id)).toEqual(["a", "ok"])
  })
  it("guarda no máximo 10", () => {
    const lista = Array.from({ length: 12 }, (_, i) => ({ id: "x" + i, nome: "n", ultimo: 1000 + i }))
    expect(registrar(lista, { id: "eu", nome: "n", agora: 2000 }).length).toBe(10)
  })
})

describe("saída remota", () => {
  const lista = [{ id: "eu", nome: "a", ultimo: 100 }, { id: "outro", nome: "b", ultimo: 90 }]

  it("pedir saída marca só o outro", () => {
    const r = pedirSaida(lista, "outro", "eu", 500)
    expect(r[1].sairEm).toBe(500)
    expect(r[0].sairEm).toBe(undefined)
    expect(deveSair(r, "outro")).toBe(true)
    expect(deveSair(r, "eu")).toBe(false)
  })
  it("não dá para pedir a saída do próprio aparelho", () => {
    expect(pedirSaida(lista, "eu", "eu", 500)).toEqual(lista)
  })
  it("sair de todos os outros", () => {
    const r = pedirSaidaDosOutros(lista, "eu", 500)
    expect(deveSair(r, "outro")).toBe(true)
    expect(deveSair(r, "eu")).toBe(false)
  })
  it("pedido mais velho que o último acesso não derruba", () => {
    expect(deveSair([{ id: "a", nome: "x", ultimo: 1000, sairEm: 500 }], "a")).toBe(false)
  })
  it("depois de consumir o pedido, não sai de novo", () => {
    const r = pedirSaida(lista, "outro", "eu", 500)
    const c = consumirPedido(r, "outro", 600)
    expect(deveSair(c, "outro")).toBe(false)
  })
  it("sem registro, não sai", () => {
    expect(deveSair([], "a")).toBe(false)
  })
})

describe("remover e limpar", () => {
  it("remove outro aparelho, nunca o próprio", () => {
    const lista = [{ id: "eu", nome: "a", ultimo: 1 }, { id: "x", nome: "b", ultimo: 1 }]
    expect(removerAparelho(lista, "x", "eu").map((a) => a.id)).toEqual(["eu"])
    expect(removerAparelho(lista, "eu", "eu").length).toBe(2)
  })
  it("limparAparelhos descarta lixo da nuvem", () => {
    const r = limparAparelhos([{ id: "a", nome: "x", ultimo: 1 }, { id: "a", nome: "dup", ultimo: 2 }, { id: "", nome: "x", ultimo: 1 }, { id: "b", nome: 3, ultimo: 1 }, null, "x"])
    expect(r.length).toBe(1)
    expect(limparAparelhos(undefined)).toEqual([])
  })
})

describe("ultimoAcessoTexto", () => {
  it("fala em minutos, horas e dias", () => {
    expect(ultimoAcessoTexto(1000, 1000 + 30000)).toBe("agora")
    expect(ultimoAcessoTexto(0, 10 * 60000)).toBe("há 10 min")
    expect(ultimoAcessoTexto(0, 3 * 3600000)).toBe("há 3 h")
    expect(ultimoAcessoTexto(0, dia)).toBe("ontem")
    expect(ultimoAcessoTexto(0, 5 * dia)).toBe("há 5 dias")
  })
})
