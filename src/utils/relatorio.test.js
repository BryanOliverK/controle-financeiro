import { describe, it, expect } from "vitest"
import { escaparHtml, montarRelatorioAnualHtml, montarRelatorioHtml, montarRelatorioIrHtml } from "./relatorio"

describe("escaparHtml", () => {
  it("escapa os caracteres perigosos", () => {
    expect(escaparHtml(`<img src=x onerror="a()"> & 'b'`))
      .toBe("&lt;img src=x onerror=&quot;a()&quot;&gt; &amp; &#39;b&#39;")
  })

  it("aceita nulo e números", () => {
    expect(escaparHtml(null)).toBe("")
    expect(escaparHtml(42)).toBe("42")
  })
})

describe("montarRelatorioHtml", () => {
  const dados = {
    titulo: "Novembro de 2026",
    geradoEm: "15/11/2026",
    resumo: { saldo: 100, entradas: 300, saidas: 200 },
    categorias: [{ nome: "Casa", valor: 200, porcentagem: 100 }],
    transacoes: [{ data: new Date(2026, 10, 5, 12).toISOString(), descricao: "Mercado", categoriaNome: "Casa", tipo: "saida", valor: 200 }]
  }

  it("monta uma página completa com o título e os dados", () => {
    const html = montarRelatorioHtml(dados)
    expect(html).toContain("<!doctype html>")
    expect(html).toContain("Novembro de 2026")
    expect(html).toContain("Mercado")
  })

  it("texto digitado pelo usuário nunca vira HTML (descrição, categoria, título)", () => {
    const html = montarRelatorioHtml({
      ...dados,
      titulo: "<script>alert(1)</script>",
      categorias: [{ nome: "<b>x</b>", valor: 1, porcentagem: 100 }],
      transacoes: [{ ...dados.transacoes[0], descricao: "<img src=x onerror=alert(1)>", categoriaNome: "<i>y</i>" }]
    })
    expect(html).not.toContain("<script>alert(1)")
    expect(html).not.toContain("<img src=x")
    expect(html).not.toContain("<b>x</b>")
    expect(html).not.toContain("<i>y</i>")
    expect(html).toContain("&lt;img src=x")
  })
})

describe("relatório anual e de imposto de renda", () => {
  const anual = {
    meses: Array.from({ length: 12 }, (_, i) => ({ mes: i + 1, entradas: i === 10 ? 1000 : 0, saidas: i === 10 ? 400 : 0, saldo: i === 10 ? 600 : 0 })),
    totais: { entradas: 1000, saidas: 400, saldo: 600 },
    mediaSaidas: 400,
    taxaPoupanca: 60,
    topCategorias: [{ categoria: "casa", valor: 400, porcentagem: 100 }]
  }

  it("anual mostra só os meses com movimento e os nomes das categorias", () => {
    const html = montarRelatorioAnualHtml({ ano: 2026, geradoEm: "x", resumo: anual, categoriasNomes: { casa: "Casa" } })
    expect(html).toContain("Novembro")
    expect(html.includes("Janeiro")).toBe(false)
    expect(html).toContain("Casa")
    expect(html).toContain("60.0%")
  })

  it("imposto de renda traz os itens, o aviso e escapa texto do usuário", () => {
    const resumo = {
      grupos: [{ id: "saude", nome: "Saúde", total: 100, itens: [{ data: new Date(2026, 2, 1, 12).toISOString(), descricao: "<b>Consulta</b>", valor: 100 }] }],
      totalDedutivel: 100, quantidade: 1, rendimentos: { total: 3000, porCategoria: [{ categoria: "salario", valor: 3000 }] }
    }
    const html = montarRelatorioIrHtml({ ano: 2026, geradoEm: "x", resumo, categoriasNomes: { salario: "Salário" } })
    expect(html).toContain("&lt;b&gt;Consulta")
    expect(html.includes("<b>Consulta")).toBe(false)
    expect(html).toContain("não calcula imposto")
    expect(html).toContain("Salário")
  })

  it("imposto de renda sem nada marcado avisa", () => {
    const html = montarRelatorioIrHtml({ ano: 2026, geradoEm: "x", resumo: { grupos: [], totalDedutivel: 0, quantidade: 0, rendimentos: { total: 0, porCategoria: [] } }, categoriasNomes: {} })
    expect(html).toContain("Nenhum lançamento foi marcado")
  })
})
