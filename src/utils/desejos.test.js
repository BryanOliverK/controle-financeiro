import { describe, expect, it } from "vitest"
import {
  MAX_DESEJOS, criarDesejo, desfazerCompra, diasDeEspera, esperaAcabou, esperarMais, limparDesejos,
  limparLink, lojaDoLink, marcarComprado, marcarDesistido, podeAdicionar, retomar, simularCompra,
  totaisDesejos, validarDesejo
} from "./desejos"

const AGORA = new Date("2026-12-02T12:00:00.000Z")
const base = { nome: "Tênis", preco: "599,90", link: "amazon.com.br/dp/1", categoria: "compras" }

describe("link e loja", () => {
  it("acrescenta https e aceita só http/https", () => {
    expect(limparLink("amazon.com.br/dp/1")).toBe("https://amazon.com.br/dp/1")
    expect(limparLink("javascript:alert(1)")).toBe("")
    expect(limparLink("ftp://x.com/a")).toBe("")
    expect(limparLink("tem espaço.com")).toBe("")
    expect(limparLink("semponto")).toBe("")
    expect(limparLink("")).toBe("")
    expect(limparLink(5)).toBe("")
  })

  it("descobre a loja pelo endereço", () => {
    expect(lojaDoLink("https://www.amazon.com.br/dp/1")).toBe("Amazon")
    expect(lojaDoLink("https://produto.mercadolivre.com.br/MLB-1")).toBe("Mercado Livre")
    expect(lojaDoLink("https://lojinha.com/x")).toBe("Lojinha")
    expect(lojaDoLink("nada")).toBe("")
  })
})

describe("validar e criar", () => {
  it("exige nome e preço, e link válido quando preenchido", () => {
    expect(validarDesejo({ nome: "", preco: 10 })).not.toBe("")
    expect(validarDesejo({ nome: "x", preco: 0 })).not.toBe("")
    expect(validarDesejo({ nome: "x", preco: 10, link: "???" })).not.toBe("")
    expect(validarDesejo({ nome: "x", preco: "10,5", link: "" })).toBe("")
  })

  it("cria com preço em número, link limpo e espera opcional", () => {
    const d = criarDesejo({ ...base, esperar: true }, "a", AGORA)
    expect(d.preco).toBe(599.9)
    expect(d.link).toBe("https://amazon.com.br/dp/1")
    expect(d.estado).toBe("quero")
    expect(diasDeEspera(d, AGORA)).toBe(7)
    expect(esperaAcabou(d, AGORA)).toBe(false)
    expect(esperaAcabou(d, new Date("2026-12-10T00:00:00Z"))).toBe(true)
    expect(criarDesejo(base, "b", AGORA).esperarAte).toBe(undefined)
  })

  it("limita a quantidade de itens 'quero' por perfil", () => {
    const lista = Array.from({ length: MAX_DESEJOS }, (_, i) => criarDesejo(base, "i" + i, AGORA))
    expect(podeAdicionar(lista, "pessoal")).toBe(false)
    expect(podeAdicionar(lista, "negocio")).toBe(true)
  })
})

describe("estados", () => {
  it("comprar guarda o valor pago e desfazer volta para 'quero'", () => {
    const d = criarDesejo({ ...base, esperar: true }, "a", AGORA)
    const c = marcarComprado(d, { valor: 550, data: "2026-12-02", transacaoIds: ["t1"] }, AGORA)
    expect(c.estado).toBe("comprei")
    expect(c.compra.valor).toBe(550)
    expect(c.compra.transacaoIds).toEqual(["t1"])
    expect(c.esperarAte).toBe(undefined)
    const v = desfazerCompra(c)
    expect(v.estado).toBe("quero")
    expect(v.compra).toBe(undefined)
  })

  it("desistir e retomar", () => {
    const d = criarDesejo(base, "a", AGORA)
    const x = marcarDesistido(d, AGORA)
    expect(x.estado).toBe("desisti")
    expect(retomar(x).estado).toBe("quero")
    expect(esperarMais(d, AGORA).esperarAte).toBe("2026-12-09T12:00:00.000Z")
  })

  it("totais: quero, comprado (valor pago) e dinheiro que não saiu", () => {
    const a = criarDesejo({ ...base, preco: 100 }, "a", AGORA)
    const b = marcarComprado(criarDesejo({ ...base, preco: 200 }, "b", AGORA), { valor: 180, data: "2026-12-02" }, AGORA)
    const c = marcarDesistido(criarDesejo({ ...base, preco: 50 }, "c", AGORA), AGORA)
    const t = totaisDesejos([a, b, c])
    expect(t.quero).toBe(100)
    expect(t.qtdQuero).toBe(1)
    expect(t.comprado).toBe(180)
    expect(t.evitado).toBe(50)
    expect(t.qtdEvitado).toBe(1)
  })
})

describe("limpar (nuvem)", () => {
  it("descarta lixo e ids repetidos, corrige estado e campos", () => {
    const ok = criarDesejo(base, "a", AGORA)
    const lixo = limparDesejos([ok, ok, null, { id: "x" }, { id: "y", nome: "n", preco: -1 }, { ...ok, id: "z", estado: "qualquer", link: "javascript:1", foto: "data:text/html;base64,AAAA" }])
    expect(lixo.length).toBe(2)
    expect(lixo[1].estado).toBe("quero")
    expect(lixo[1].link).toBe(undefined)
    expect(lixo[1].foto).toBe(undefined)
    expect(limparDesejos("x")).toEqual([])
  })

  it("só guarda 'compra' quando o estado é comprei e os dados fazem sentido", () => {
    const comprado = marcarComprado(criarDesejo(base, "a", AGORA), { valor: 10, data: "2026-12-02", transacaoIds: ["t"] }, AGORA)
    expect(limparDesejos([comprado])[0].compra.valor).toBe(10)
    expect(limparDesejos([{ ...comprado, compra: { valor: 0, data: "x" } }])[0].compra).toBe(undefined)
  })
})

describe("simular a compra", () => {
  const dados = { saldoHoje: 1000, saldoPrevisto: 400, gastoMes: 500, itens: [{ valor: 300, categoria: "compras" }] }

  it("cabe quando sobra e nada passa de 80%", () => {
    const s = simularCompra({ ...dados, metaGasto: 5000, orcamentos: { compras: 2000 } })
    expect(s.saldoDepois).toBe(700)
    expect(s.previstoDepois).toBe(100)
    expect(s.veredito).toBe("cabe")
  })

  it("aperta quando o previsto fica negativo ou cruza 80% de uma meta", () => {
    expect(simularCompra({ ...dados, saldoPrevisto: 200 }).veredito).toBe("aperta")
    expect(simularCompra({ ...dados, metaGasto: 1000 }).veredito).toBe("aperta")
  })

  it("estoura quando o saldo fica negativo ou passa da meta/orçamento", () => {
    expect(simularCompra({ ...dados, saldoHoje: 100 }).veredito).toBe("estoura")
    expect(simularCompra({ ...dados, metaGasto: 700 }).veredito).toBe("estoura")
    const o = simularCompra({ ...dados, orcamentos: { compras: 250 }, gastoCategoria: () => 0 })
    expect(o.veredito).toBe("estoura")
    expect(o.orcamentosAfetados.length).toBe(1)
  })

  it("soma vários itens em centavos", () => {
    const s = simularCompra({ saldoHoje: 100, itens: [{ valor: 0.1, categoria: "x" }, { valor: 0.2, categoria: "x" }] })
    expect(s.total).toBe(0.3)
  })
})
