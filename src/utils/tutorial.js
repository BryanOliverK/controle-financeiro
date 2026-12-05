// Tutorial do app: os passos e as contas dos exemplos que a pessoa pode mexer.
// Tudo aqui é lógica pura (sem tela), então dá para testar.
// Os exemplos usam números inventados: o tutorial nunca lê os dados reais da pessoa.

import { interpretarRapido, sugerirCategoria } from "./rapido"
import { infoCategoria } from "./categorias"

export const PASSOS = [
  {
    id: "bemvindo",
    titulo: "Seu dinheiro, em ordem",
    texto: "Em poucos passos você vê como lançar, acompanhar e planejar. Os exemplos são para mexer: nada do que você fizer aqui afeta seus dados.",
    pontos: ["Dura uns 2 minutos", "Dá para pular quando quiser", "Fica em Perfil, para rever depois"]
  },
  {
    id: "lancar",
    titulo: "Lance em uma frase",
    texto: "Escreva do jeito que falaria: o valor, o que foi e, se quiser, uma #etiqueta. O app entende se é entrada ou saída e sugere a categoria.",
    pontos: ["Use + para entrada: + salário 3000", "Use #palavra para etiquetar", "Quanto mais você usa, mais ele acerta"],
    aba: "nova",
    rotuloAba: "Lançar agora"
  },
  {
    id: "inicio",
    titulo: "O Início conta como o mês termina",
    texto: "O saldo aparece como uma nota, e a previsão mostra se o mês fecha no azul ou no vermelho, no ritmo dos seus gastos.",
    pontos: ["Saldo do mês e de cada período", "Previsão com contas que ainda vencem", "Últimas transações num toque"],
    aba: "inicio",
    rotuloAba: "Ver o Início"
  },
  {
    id: "metas",
    titulo: "Metas que avisam antes de estourar",
    texto: "Defina quanto quer gastar no mês, geral ou por categoria. A barra muda de cor quando você se aproxima do limite.",
    pontos: ["Meta geral do mês", "Orçamento por categoria", "Para onde foi o dinheiro, em gráficos"],
    aba: "graficos",
    rotuloAba: "Ver Gráficos"
  },
  {
    id: "caixinhas",
    titulo: "Caixinhas para cada objetivo",
    texto: "Separe dinheiro para uma viagem, uma reserva ou um sonho. Cada caixinha tem meta, e o app simula o rendimento pelo CDI.",
    pontos: ["Guarde e retire quando quiser", "Veja quanto falta por mês", "Rendimento estimado pelo CDI"],
    aba: "caixinhas",
    rotuloAba: "Ver Caixinhas"
  },
  {
    id: "desejos",
    titulo: "Desejos: pense antes de comprar",
    texto: "Cole o link do que você quer, e o app traz nome, preço e foto. Simule se cabe no mês e, se quiser, espere 7 dias antes de decidir.",
    pontos: ["Preencher pelo link", "Histórico de preço", "Veja se cabe antes de gastar"],
    aba: "desejos",
    rotuloAba: "Ver Desejos"
  },
  {
    id: "grupos",
    titulo: "Grupos: divida sem confusão",
    texto: "Crie um grupo, convide por código e lance as despesas. O app calcula quem deve quanto e mostra o menor número de acertos.",
    pontos: ["Convite por código", "Saldos de cada pessoa", "Acertos registrados no grupo"],
    aba: "grupos",
    rotuloAba: "Ver Grupos"
  },
  {
    id: "futuro",
    titulo: "Planeje o futuro",
    texto: "Veja quanto um aporte mensal vira com o tempo, simule financiamentos e aposentadoria e gere relatórios do mês e do ano.",
    pontos: ["Meta com prazo", "Financiamento e aposentadoria", "Relatórios em PDF e imposto de renda"],
    aba: "futuro",
    rotuloAba: "Ver Meu futuro"
  },
  {
    id: "seguranca",
    titulo: "Seus dados, só seus",
    texto: "Esconda os valores quando houver gente por perto, proteja o app com PIN e guarde cópias. Nos atalhos de teclado, P esconde os valores e N lança.",
    pontos: ["Modo privado com um toque", "PIN, biometria e bloqueio automático", "Cópias na nuvem e backup em arquivo"],
    aba: "perfil",
    rotuloAba: "Abrir o Perfil"
  }
]

export const TOTAL_PASSOS = PASSOS.length

// Limita o índice ao intervalo dos passos
export function limitarPasso(i) {
  const n = Math.trunc(Number(i))

  return Number.isFinite(n) ? Math.min(TOTAL_PASSOS - 1, Math.max(0, n)) : 0
}

// ---------- Exemplo: lançamento em uma frase ----------

export function demoRapido(texto) {
  const r = interpretarRapido(String(texto ?? ""))

  if (!r.ok) {
    return { ok: false, motivo: r.motivo }
  }

  const { categoria } = sugerirCategoria(r.descricao, r.tipo, [])

  return {
    ok: true,
    tipo: r.tipo,
    valor: r.valor,
    descricao: r.descricao,
    categoria: infoCategoria(categoria)?.nome || "Outros",
    etiquetas: r.etiquetas || []
  }
}

// ---------- Exemplo: meta de gastos ----------

export const META_EXEMPLO = 2000

// pct = quanto da meta já foi gasto (0 a 120)
export function nivelMeta(pct) {
  if (pct >= 100) return "estourado"
  if (pct >= 80) return "alerta"
  return "ok"
}

// ---------- Exemplo: caixinha ----------

export const CAIXINHA_META = 1000
export const CAIXINHA_PASSO = 100

export function guardarNaCaixinha(saldo) {
  return Math.min(CAIXINHA_META, Math.max(0, saldo) + CAIXINHA_PASSO)
}

// ---------- Exemplo: cabe no mês? ----------

export const SALDO_EXEMPLO = 1800

export function vereditoCompra(preco, saldo = SALDO_EXEMPLO) {
  if (preco > saldo) return "estoura"
  if (preco > saldo * 0.6) return "aperta"
  return "cabe"
}

// ---------- Exemplo: dividir a conta ----------

// Divide em centavos sem perder nada: as primeiras pessoas levam o centavo que sobra
export function dividirConta(total, pessoas) {
  const n = Math.max(1, Math.trunc(pessoas))
  const centavos = Math.round(Math.max(0, total) * 100)
  const base = Math.floor(centavos / n)
  const resto = centavos - base * n

  return Array.from({ length: n }, (_, i) => (base + (i < resto ? 1 : 0)) / 100)
}

// ---------- Exemplo: aporte mensal com juros ----------

export const APORTE_EXEMPLO = 300
export const TAXA_MENSAL_EXEMPLO = 0.008

export function projetarAporte(anos, aporte = APORTE_EXEMPLO, taxa = TAXA_MENSAL_EXEMPLO) {
  const meses = Math.max(0, Math.round(anos * 12))
  let total = 0

  for (let i = 0; i < meses; i++) {
    total = total * (1 + taxa) + aporte
  }

  return Math.round(total * 100) / 100
}

// Pontos da curva (um por ano) para desenhar
export function curvaAporte(anosMax, aporte = APORTE_EXEMPLO, taxa = TAXA_MENSAL_EXEMPLO) {
  return Array.from({ length: anosMax + 1 }, (_, a) => projetarAporte(a, aporte, taxa))
}

// ---------- Escolha da pessoa (guardada neste aparelho) ----------

export const ESCOLHAS_TUTORIAL = ["", "visto", "adiado"]

export function escolhaValida(v) {
  return ESCOLHAS_TUTORIAL.includes(v) ? v : ""
}

// O convite só aparece se a pessoa ainda não escolheu e nada mais está na frente
export function deveConvidar({ escolha, logado, sincronizado, bloqueado, ocupado }) {
  return escolhaValida(escolha) === "" && Boolean(logado) && Boolean(sincronizado) && !bloqueado && !ocupado
}
