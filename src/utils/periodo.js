// Dados de um período (um mês ou o ano inteiro) para os relatórios.
// Guardar/retirar de caixinha não conta como entrada nem saída.

import { chaveMes } from "./formatar"

const centavos = (v) => Math.round(v * 100)
const reais = (c) => c / 100

// mes: 1 a 12, ou null para o ano inteiro
export function dadosDoPeriodo(transacoes, ano, mes = null) {
  const prefixo = mes ? `${ano}-${String(mes).padStart(2, "0")}` : `${ano}-`
  const doPeriodo = transacoes
    .filter((t) => chaveMes(t.data).startsWith(prefixo))
    .sort((a, b) => new Date(a.data) - new Date(b.data))

  let entradas = 0
  let saidas = 0
  const porCategoria = {}

  for (const t of doPeriodo) {
    if (t.categoria === "caixinha") continue

    const c = centavos(t.valor)

    if (t.tipo === "entrada") {
      entradas += c
    } else if (t.tipo === "saida") {
      saidas += c
      const chave = t.categoria || "sem-categoria"
      porCategoria[chave] = (porCategoria[chave] || 0) + c
    }
  }

  const categorias = Object.entries(porCategoria)
    .sort((a, b) => b[1] - a[1])
    .map(([categoria, c]) => ({
      categoria,
      valor: reais(c),
      porcentagem: saidas > 0 ? (c / saidas) * 100 : 0
    }))

  return {
    transacoes: doPeriodo,
    resumo: {
      entradas: reais(entradas),
      saidas: reais(saidas),
      saldo: reais(entradas - saidas),
      taxaPoupanca: entradas > 0 ? ((entradas - saidas) / entradas) * 100 : null
    },
    categorias
  }
}
