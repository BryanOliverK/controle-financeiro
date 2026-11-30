// Imposto de renda: o app não calcula imposto. Ele organiza os lançamentos que
// você marcou como dedutíveis (saúde, educação...) para você levar ao contador
// ou conferir na declaração. Regras e limites mudam todo ano: confira na Receita.

import { celulaCSV, chaveMes } from "./formatar"

export const TIPOS_IR = [
  { id: "saude", nome: "Saúde" },
  { id: "educacao", nome: "Educação" },
  { id: "previdencia", nome: "Previdência privada (PGBL)" },
  { id: "pensao", nome: "Pensão alimentícia" },
  { id: "outros", nome: "Outras despesas dedutíveis" }
]

const IDS = new Set(TIPOS_IR.map((t) => t.id))

const centavos = (v) => Math.round(v * 100)
const reais = (c) => c / 100

// Aceita só um tipo conhecido (vem do formulário, do backup ou da nuvem)
export function limparIr(valor) {
  return typeof valor === "string" && IDS.has(valor) ? valor : ""
}

export function nomeIr(id) {
  return TIPOS_IR.find((t) => t.id === id)?.nome || ""
}

// Resumo do ano: despesas dedutíveis por tipo e rendimentos (entradas) por categoria
export function resumoIR(transacoes, ano) {
  const grupos = TIPOS_IR.map((t) => ({ id: t.id, nome: t.nome, centavos: 0, itens: [] }))
  const entradas = {}
  let totalEntradas = 0

  for (const t of transacoes) {
    if (t.categoria === "caixinha" || !chaveMes(t.data).startsWith(`${ano}-`)) continue

    const c = centavos(t.valor)

    if (t.tipo === "saida" && limparIr(t.ir)) {
      const g = grupos.find((x) => x.id === t.ir)

      g.centavos += c
      g.itens.push({ data: t.data, descricao: t.descricao, valor: t.valor })
    } else if (t.tipo === "entrada") {
      const chave = t.categoria || "sem-categoria"

      entradas[chave] = (entradas[chave] || 0) + c
      totalEntradas += c
    }
  }

  const comItens = grupos
    .filter((g) => g.itens.length > 0)
    .map((g) => ({
      id: g.id,
      nome: g.nome,
      total: reais(g.centavos),
      itens: g.itens.sort((a, b) => new Date(a.data) - new Date(b.data))
    }))

  return {
    ano,
    grupos: comItens,
    totalDedutivel: reais(comItens.reduce((s, g) => s + centavos(g.total), 0)),
    quantidade: comItens.reduce((s, g) => s + g.itens.length, 0),
    rendimentos: {
      total: reais(totalEntradas),
      porCategoria: Object.entries(entradas)
        .sort((a, b) => b[1] - a[1])
        .map(([categoria, c]) => ({ categoria, valor: reais(c) }))
    }
  }
}

// Linhas do CSV (separador ";", BOM para o Excel abrir com acentos)
export function csvIR(resumo) {
  const linhas = [["Tipo", "Data", "Descrição", "Valor"]]

  for (const g of resumo.grupos) {
    for (const i of g.itens) {
      linhas.push([
        g.nome,
        new Date(i.data).toLocaleDateString("pt-BR"),
        celulaCSV(i.descricao),
        i.valor.toFixed(2).replace(".", ",")
      ])
    }
  }

  return "﻿" + linhas.map((l) => l.join(";")).join("\n")
}
