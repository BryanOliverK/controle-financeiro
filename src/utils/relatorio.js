// Relatório do mês para salvar como PDF: monta uma página HTML própria para
// impressão e abre a janela de impressão do navegador (opção "Salvar como PDF").

import { brl } from "./formatar"

// Tudo que vem do usuário passa por aqui antes de entrar no HTML
export function escaparHtml(texto) {
  return String(texto ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;")
}

function dataCurta(iso) {
  return new Date(iso).toLocaleDateString("pt-BR")
}

const ESTILO = `
  * { box-sizing: border-box; }
  body { margin: 0; padding: 32px; font-family: system-ui, -apple-system, "Segoe UI", Arial, sans-serif; color: #16211e; font-size: 13px; }
  h1 { margin: 0 0 4px; font-size: 24px; }
  h2 { margin: 28px 0 10px; font-size: 15px; }
  .sub { color: #5f6f6a; margin: 0 0 24px; }
  .cards { display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; }
  .card { border: 1px solid #e3e8e6; border-radius: 10px; padding: 14px 16px; }
  .card span { display: block; color: #5f6f6a; font-size: 12px; margin-bottom: 6px; }
  .card strong { font-size: 20px; }
  .entrada { color: #178a5a; } .saida { color: #d1432f; }
  table { width: 100%; border-collapse: collapse; }
  th, td { text-align: left; padding: 7px 8px; border-bottom: 1px solid #e3e8e6; }
  th { font-size: 11px; text-transform: uppercase; letter-spacing: .04em; color: #5f6f6a; }
  td.valor, th.valor { text-align: right; white-space: nowrap; font-variant-numeric: tabular-nums; }
  tr { break-inside: avoid; }
  .rodape { margin-top: 28px; color: #8a9893; font-size: 11px; }
  @page { size: A4; margin: 14mm; }
  @media print { body { padding: 0; } }
`

// categorias: [{ nome, valor, porcentagem }]
// transacoes: [{ data, descricao, categoriaNome, tipo, valor }]
export function montarRelatorioHtml({ titulo, geradoEm, resumo, categorias, transacoes }) {

  const linhasCategorias = categorias.map((c) => `
    <tr>
      <td>${escaparHtml(c.nome)}</td>
      <td class="valor">${brl(c.valor)}</td>
      <td class="valor">${c.porcentagem.toFixed(1)}%</td>
    </tr>`).join("")

  const linhasTransacoes = transacoes.map((t) => `
    <tr>
      <td>${escaparHtml(dataCurta(t.data))}</td>
      <td>${escaparHtml(t.descricao)}</td>
      <td>${escaparHtml(t.categoriaNome)}</td>
      <td class="valor ${t.tipo === "entrada" ? "entrada" : "saida"}">${t.tipo === "entrada" ? "+" : "-"}${brl(t.valor)}</td>
    </tr>`).join("")

  return `<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<title>${escaparHtml(`Relatório - ${titulo}`)}</title>
<style>${ESTILO}</style>
</head>
<body>
  <h1>Controle Financeiro</h1>
  <p class="sub">Relatório: ${escaparHtml(titulo)}</p>

  <div class="cards">
    <div class="card"><span>Saldo</span><strong>${brl(resumo.saldo)}</strong></div>
    <div class="card"><span>Entradas</span><strong class="entrada">${brl(resumo.entradas)}</strong></div>
    <div class="card"><span>Saídas</span><strong class="saida">${brl(resumo.saidas)}</strong></div>
  </div>

  ${categorias.length > 0 ? `
  <h2>Gastos por categoria</h2>
  <table>
    <thead><tr><th>Categoria</th><th class="valor">Total</th><th class="valor">%</th></tr></thead>
    <tbody>${linhasCategorias}</tbody>
  </table>` : ""}

  <h2>Transações (${transacoes.length})</h2>
  <table>
    <thead><tr><th>Data</th><th>Descrição</th><th>Categoria</th><th class="valor">Valor</th></tr></thead>
    <tbody>${linhasTransacoes}</tbody>
  </table>

  <p class="rodape">Gerado em ${escaparHtml(geradoEm)}</p>
</body>
</html>`
}

const MESES = ["Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho", "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"]

const AVISO_IR = "Este resumo apenas organiza os lançamentos que você marcou. Ele não calcula imposto nem substitui a orientação de um contador. Limites e regras de dedução mudam a cada ano: confira na Receita Federal."

// Relatório do ano: mês a mês, totais e maiores categorias (resumo: resultado de resumoDoAno)
export function montarRelatorioAnualHtml({ ano, geradoEm, resumo, categoriasNomes }) {
  const linhasMeses = resumo.meses
    .filter((m) => m.entradas > 0 || m.saidas > 0)
    .map((m) => `
    <tr>
      <td>${escaparHtml(MESES[m.mes - 1])}</td>
      <td class="valor entrada">${brl(m.entradas)}</td>
      <td class="valor saida">${brl(m.saidas)}</td>
      <td class="valor">${brl(m.saldo)}</td>
    </tr>`).join("")

  const linhasCategorias = resumo.topCategorias.map((c) => `
    <tr>
      <td>${escaparHtml(categoriasNomes[c.categoria] || c.categoria)}</td>
      <td class="valor">${brl(c.valor)}</td>
      <td class="valor">${c.porcentagem.toFixed(1)}%</td>
    </tr>`).join("")

  const poupanca = resumo.taxaPoupanca === null ? "-" : `${resumo.taxaPoupanca.toFixed(1)}%`

  return `<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<title>${escaparHtml(`Relatório anual - ${ano}`)}</title>
<style>${ESTILO}</style>
</head>
<body>
  <h1>Controle Financeiro</h1>
  <p class="sub">Relatório anual: ${escaparHtml(ano)}</p>

  <div class="cards">
    <div class="card"><span>Entradas</span><strong class="entrada">${brl(resumo.totais.entradas)}</strong></div>
    <div class="card"><span>Saídas</span><strong class="saida">${brl(resumo.totais.saidas)}</strong></div>
    <div class="card"><span>Saldo do ano</span><strong>${brl(resumo.totais.saldo)}</strong></div>
  </div>

  <p class="sub" style="margin-top:14px">Taxa de poupança: ${escaparHtml(poupanca)} · Média de saídas por mês: ${brl(resumo.mediaSaidas)}</p>

  <h2>Mês a mês</h2>
  <table>
    <thead><tr><th>Mês</th><th class="valor">Entradas</th><th class="valor">Saídas</th><th class="valor">Saldo</th></tr></thead>
    <tbody>${linhasMeses}</tbody>
  </table>

  ${resumo.topCategorias.length > 0 ? `
  <h2>Onde mais gastou</h2>
  <table>
    <thead><tr><th>Categoria</th><th class="valor">Total</th><th class="valor">%</th></tr></thead>
    <tbody>${linhasCategorias}</tbody>
  </table>` : ""}

  <p class="rodape">Gerado em ${escaparHtml(geradoEm)}</p>
</body>
</html>`
}

// Imposto de renda (resumo: resultado de resumoIR)
export function montarRelatorioIrHtml({ ano, geradoEm, resumo, categoriasNomes }) {
  const blocos = resumo.grupos.map((g) => `
  <h2>${escaparHtml(g.nome)} · ${brl(g.total)}</h2>
  <table>
    <thead><tr><th>Data</th><th>Descrição</th><th class="valor">Valor</th></tr></thead>
    <tbody>${g.itens.map((i) => `
      <tr>
        <td>${escaparHtml(dataCurta(i.data))}</td>
        <td>${escaparHtml(i.descricao)}</td>
        <td class="valor">${brl(i.valor)}</td>
      </tr>`).join("")}
    </tbody>
  </table>`).join("")

  const rendimentos = resumo.rendimentos.porCategoria.map((c) => `
    <tr>
      <td>${escaparHtml(categoriasNomes[c.categoria] || c.categoria)}</td>
      <td class="valor">${brl(c.valor)}</td>
    </tr>`).join("")

  return `<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<title>${escaparHtml(`Imposto de renda - ${ano}`)}</title>
<style>${ESTILO}</style>
</head>
<body>
  <h1>Controle Financeiro</h1>
  <p class="sub">Resumo para imposto de renda: ${escaparHtml(ano)}</p>

  <div class="cards">
    <div class="card"><span>Despesas marcadas como dedutíveis</span><strong>${brl(resumo.totalDedutivel)}</strong></div>
    <div class="card"><span>Lançamentos marcados</span><strong>${resumo.quantidade}</strong></div>
    <div class="card"><span>Entradas no ano</span><strong class="entrada">${brl(resumo.rendimentos.total)}</strong></div>
  </div>

  ${blocos || '<p class="sub" style="margin-top:20px">Nenhum lançamento foi marcado como dedutível neste ano.</p>'}

  ${rendimentos ? `
  <h2>Entradas por categoria</h2>
  <table>
    <thead><tr><th>Categoria</th><th class="valor">Total</th></tr></thead>
    <tbody>${rendimentos}</tbody>
  </table>
  <p class="sub" style="margin-top:8px">Se uma entrada é tributável ou isenta depende da fonte pagadora. Use os informes de rendimentos para declarar.</p>` : ""}

  <p class="rodape">${escaparHtml(AVISO_IR)}</p>
  <p class="rodape">Gerado em ${escaparHtml(geradoEm)}</p>
</body>
</html>`
}

// Abre a impressão sem popup (iframe escondido). Retorna false se não deu.
export function imprimirRelatorio(html) {
  const quadro = document.createElement("iframe")

  quadro.setAttribute("aria-hidden", "true")
  quadro.style.cssText = "position:fixed;right:0;bottom:0;width:0;height:0;border:0;"

  quadro.onload = () => {
    try {
      quadro.contentWindow.focus()
      quadro.contentWindow.print()
    } finally {
      // Dá tempo da janela de impressão abrir antes de limpar
      setTimeout(() => quadro.remove(), 60000)
    }
  }

  quadro.srcdoc = html
  document.body.appendChild(quadro)

  return true
}

