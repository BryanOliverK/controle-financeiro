import { limparEtiquetas } from "./etiquetas"
import { celulaCSV } from "./formatar"
import { nomeIr } from "./ir"

// Monta o CSV (separador ";" e BOM para o Excel abrir com acentos) e baixa.
export function baixarCSV(transacoes, nomeArquivo) {
  const cabecalho = ["Data", "Descrição", "Tipo", "Categoria", "Valor", "Etiquetas", "Imposto de renda"]

  const linhas = transacoes.map((t) => [
    new Date(t.data).toLocaleDateString("pt-BR"),
    celulaCSV(t.descricao),
    t.tipo === "entrada" ? "Entrada" : "Saída",
    t.categoria || "",
    t.valor.toFixed(2).replace(".", ","),
    limparEtiquetas(t.etiquetas).join(", "),
    nomeIr(t.ir)
  ])

  const csv = "﻿" + [cabecalho, ...linhas]
    .map((linha) => linha.join(";"))
    .join("\n")

  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" })
  const url = URL.createObjectURL(blob)
  const link = document.createElement("a")

  link.href = url
  link.download = nomeArquivo
  link.click()

  URL.revokeObjectURL(url)
}

// Baixa um texto qualquer como arquivo (usado pelo CSV do imposto de renda)
export function baixarTexto(conteudo, nomeArquivo) {
  const blob = new Blob([conteudo], { type: "text/csv;charset=utf-8;" })
  const url = URL.createObjectURL(blob)
  const link = document.createElement("a")

  link.href = url
  link.download = nomeArquivo
  link.click()

  URL.revokeObjectURL(url)
}
