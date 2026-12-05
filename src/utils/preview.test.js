import { describe, expect, it } from "vitest"
import { extrair, lerPreco } from "../../api/preview.mjs"
import { avisoLojaBloqueou, buscarPreview } from "./previewLink"
import { atualizarPreco, criarDesejo, limparDesejos, limparHistorico, menorPreco, registrarPreco, variacaoPreco } from "./desejos"

describe("api/preview: ler preço", () => {
  it("entende os formatos de preço das lojas", () => {
    expect(lerPreco("R$ 1.299,90")).toBe(1299.9)
    expect(lerPreco("1299.90")).toBe(1299.9)
    expect(lerPreco("1,299.50")).toBe(1299.5)
    expect(lerPreco("299")).toBe(299)
    expect(lerPreco("1.299")).toBe(1299)
    expect(lerPreco(49.9)).toBe(49.9)
    expect(lerPreco("grátis")).toBe(0)
    expect(lerPreco("")).toBe(0)
    expect(lerPreco(-5)).toBe(0)
  })
})

describe("api/preview: extrair da página", () => {
  it("prefere os dados estruturados (JSON-LD)", () => {
    const html = `<head><title>Loja</title><meta property="og:title" content="Outro"><script type="application/ld+json">{"@type":"Product","name":"Fone Pro","image":["/f.jpg"],"offers":{"@type":"Offer","price":"299.90"}}</script></head>`
    expect(extrair(html)).toEqual({ titulo: "Fone Pro", preco: 299.9, foto: "/f.jpg" })
  })

  it("acha o produto dentro de @graph e usa o menor preço de várias ofertas", () => {
    const html = `<script type="application/ld+json">{"@graph":[{"@type":"WebSite"},{"@type":"Product","name":"Tênis","offers":[{"price":"500"},{"price":"450,00"}]}]}</script>`
    const r = extrair(html)
    expect(r.titulo).toBe("Tênis")
    expect(r.preco).toBe(450)
  })

  it("usa as etiquetas og: quando não há JSON-LD", () => {
    const html = `<meta property="og:title" content="Mochila &amp; Cia"><meta content="189,00" property="product:price:amount"><meta property="og:image" content="https://x.com/a.png">`
    expect(extrair(html)).toEqual({ titulo: "Mochila & Cia", preco: 189, foto: "https://x.com/a.png" })
  })

  it("ignora JSON quebrado e cai para o título da página", () => {
    const html = `<title> Minha loja </title><script type="application/ld+json">{quebrado</script>`
    expect(extrair(html)).toEqual({ titulo: "Minha loja", preco: 0, foto: "" })
  })
})

describe("buscarPreview (cliente)", () => {
  const resposta = (corpo, { ok = true, tipo = "application/json" } = {}) => ({
    ok,
    headers: { get: () => tipo },
    json: async () => corpo
  })

  it("devolve os dados quando a função responde", async () => {
    const r = await buscarPreview("loja.com.br/p", async (url) => {
      expect(url).toContain("/api/preview?url=" + encodeURIComponent("https://loja.com.br/p"))
      return resposta({ ok: true, titulo: "Fone", preco: 299.9, foto: "data:image/png;base64,AAA", loja: "loja.com.br" })
    })
    expect(r).toEqual({ ok: true, titulo: "Fone", preco: 299.9, foto: "data:image/png;base64,AAA", loja: "loja.com.br" })
  })

  it("não aceita foto que não seja imagem", async () => {
    const r = await buscarPreview("https://a.com/p", async () => resposta({ ok: true, titulo: "X", preco: 1, foto: "javascript:alert(1)" }))
    expect(r.foto).toBe("")
  })

  it("explica quando a loja não deixa ler", async () => {
    const r = await buscarPreview("https://a.com/p", async () => resposta({ ok: false, erro: "a loja respondeu 403" }))
    expect(r.ok).toBe(false)
    expect(r.erro).toMatch(/Preencha à mão/)
    expect(r.erro).toMatch(/O A bloqueia|Essa loja bloqueia/)
  })

  it("trata a falta do servidor (modo dev) e erros de rede sem quebrar", async () => {
    expect((await buscarPreview("https://a.com/p", async () => resposta("<html>", { tipo: "text/html" }))).ok).toBe(false)
    expect((await buscarPreview("https://a.com/p", async () => { throw new Error("offline") })).ok).toBe(false)
  })

  it("recusa link inválido sem chamar o servidor", async () => {
    let chamou = false
    const r = await buscarPreview("não é link", async () => { chamou = true })
    expect(r.ok).toBe(false)
    expect(chamou).toBe(false)
  })
})

describe("histórico de preço dos desejos", () => {
  const base = { nome: "Fone", preco: 349, categoria: "compras" }
  const dia = (d) => new Date(`2026-12-${d}T12:00:00`)

  it("o item novo já começa com o preço do dia", () => {
    const d = criarDesejo(base, "a", dia("01"))
    expect(d.historico).toEqual([{ d: "2026-12-01", p: 349 }])
  })

  it("atualizar preço muda o valor, registra e calcula a queda", () => {
    let d = criarDesejo(base, "a", dia("01"))
    d = atualizarPreco(d, 299.9, dia("05"))
    expect(d.preco).toBe(299.9)
    expect(d.historico).toEqual([{ d: "2026-12-01", p: 349 }, { d: "2026-12-05", p: 299.9 }])
    expect(variacaoPreco(d)).toEqual({ de: 349, para: 299.9, pct: -14 })
    expect(menorPreco(d)).toBe(299.9)
  })

  it("duas leituras no mesmo dia ficam uma só", () => {
    let d = criarDesejo(base, "a", dia("01"))
    d = atualizarPreco(d, 330, dia("02"))
    d = atualizarPreco(d, 320, dia("02"))
    expect(d.historico).toHaveLength(2)
    expect(d.historico[1]).toEqual({ d: "2026-12-02", p: 320 })
  })

  it("item antigo sem histórico começa com o preço que já tinha", () => {
    const antigo = { id: "a", nome: "X", preco: 100, estado: "quero", categoria: "outros", criadoEm: dia("01").toISOString() }
    const d = atualizarPreco(antigo, 90, dia("03"))
    expect(d.historico).toEqual([{ d: "2026-12-01", p: 100 }, { d: "2026-12-03", p: 90 }])
  })

  it("preço igual não mostra variação e preço inválido é ignorado", () => {
    const d = criarDesejo(base, "a", dia("01"))
    expect(variacaoPreco(registrarPreco(d, 349, dia("02")))).toBe(null)
    expect(atualizarPreco(d, 0, dia("02"))).toBe(d)
    expect(atualizarPreco(d, "abc", dia("02"))).toBe(d)
  })

  it("limpa o histórico vindo da nuvem: ordena, remove lixo e limita a 30", () => {
    const bruto = [{ d: "2026-12-03", p: 3 }, { d: "x", p: 1 }, { d: "2026-12-01", p: -5 }, { d: "2026-12-02", p: 2 }, null, { d: "2026-12-02", p: 2.5 }]
    expect(limparHistorico(bruto)).toEqual([{ d: "2026-12-02", p: 2.5 }, { d: "2026-12-03", p: 3 }])
    const muitos = Array.from({ length: 45 }, (_, i) => ({ d: `2026-${String(1 + Math.floor(i / 28)).padStart(2, "0")}-${String(1 + (i % 28)).padStart(2, "0")}`, p: 10 + i }))
    expect(limparHistorico(muitos)).toHaveLength(30)
  })

  it("o histórico sobrevive à limpeza geral dos desejos", () => {
    const d = atualizarPreco(criarDesejo(base, "a", dia("01")), 300, dia("04"))
    expect(limparDesejos([d])[0].historico).toEqual(d.historico)
  })
})

describe("aviso de loja que bloqueia", () => {
  it("cita a loja e sugere lojas que costumam funcionar", () => {
    const a = avisoLojaBloqueou("https://pt.aliexpress.com/item/1.html")
    expect(a).toMatch(/^O AliExpress bloqueia/)
    expect(a).toMatch(/Mercado Livre/)
    expect(avisoLojaBloqueou("nada")).toMatch(/^Essa loja bloqueia/)
  })
})
