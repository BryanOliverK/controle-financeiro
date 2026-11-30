// Planejador de vida: simulações de meta com prazo, financiamento e aposentadoria.
// São estimativas para comparar caminhos, não promessas: não consideram imposto,
// taxas nem a variação dos juros ao longo do tempo.

import { brl, chaveMes } from "./formatar"

export const TIPOS_PLANO = [
  { id: "meta", nome: "Meta com prazo" },
  { id: "financiamento", nome: "Financiamento" },
  { id: "aposentadoria", nome: "Aposentadoria" }
]

export const MAX_CENARIOS = 12
const TAMANHO_NOME = 40

// Campos de cada simulação. "padrao" pode ser um número ou o nome de um valor sugerido pelo app (ctx).
export const CAMPOS = {
  meta: [
    { id: "valorMeta", rotulo: "Quanto você quer juntar", sufixo: "R$", padrao: "" },
    { id: "guardado", rotulo: "O que você já tem para isso", sufixo: "R$", padrao: "0" },
    { id: "prazo", rotulo: "Em quanto tempo", sufixo: "meses", padrao: "" },
    { id: "rendimento", rotulo: "Rendimento", sufixo: "% ao ano", padrao: "@rendimento", ajuda: "Começa com o seu CDI das caixinhas. Use 0 para guardar sem render." },
    { id: "aporte", rotulo: "Se eu guardar por mês (opcional)", sufixo: "R$", padrao: "", ajuda: "Preencha para saber em quanto tempo você chega." }
  ],
  financiamento: [
    { id: "valorBem", rotulo: "Valor do bem", sufixo: "R$", padrao: "" },
    { id: "entrada", rotulo: "Entrada", sufixo: "R$", padrao: "0" },
    { id: "prazo", rotulo: "Prazo", sufixo: "meses", padrao: "48" },
    { id: "juros", rotulo: "Juros", sufixo: "% ao mês", padrao: "1.5" }
  ],
  aposentadoria: [
    { id: "idadeAtual", rotulo: "Sua idade hoje", sufixo: "anos", padrao: "" },
    { id: "idadeAlvo", rotulo: "Idade para parar de depender de salário", sufixo: "anos", padrao: "60" },
    { id: "patrimonio", rotulo: "O que você já tem investido", sufixo: "R$", padrao: "@patrimonio" },
    { id: "aporte", rotulo: "Quanto guarda por mês", sufixo: "R$", padrao: "@sobra" },
    { id: "rentabilidade", rotulo: "Rentabilidade acima da inflação", sufixo: "% ao ano", padrao: "4", ajuda: "Os valores ficam em dinheiro de hoje. 4% é um número prudente." },
    { id: "renda", rotulo: "Renda mensal desejada (valores de hoje)", sufixo: "R$", padrao: "@custo" },
    { id: "retirada", rotulo: "Retirada anual do patrimônio", sufixo: "% ao ano", padrao: "4", ajuda: "A regra dos 4% é uma referência, não uma garantia." }
  ]
}

// "1.234,56" ou "1234.56" -> número (NaN se não der)
export function num(texto) {
  if (typeof texto === "number") return texto

  const t = String(texto ?? "").trim()
  if (t === "") return NaN

  const limpo = t.includes(",") ? t.replace(/\./g, "").replace(",", ".") : t
  return Number(limpo)
}

// Valores iniciais de um tipo, usando o que o app sabe do usuário
export function valoresIniciais(tipo, ctx) {
  const sugestoes = {
    "@rendimento": ctx.rendimentoAnual > 0 ? String(Math.round(ctx.rendimentoAnual * 100) / 100) : "0",
    "@patrimonio": ctx.patrimonio > 0 ? String(Math.round(ctx.patrimonio)) : "0",
    "@sobra": ctx.sobraMedia > 0 ? String(Math.round(ctx.sobraMedia)) : "",
    "@custo": ctx.custoMensal > 0 ? String(Math.round(ctx.custoMensal)) : ""
  }

  return Object.fromEntries(CAMPOS[tipo].map((c) => [c.id, c.padrao.startsWith("@") ? sugestoes[c.padrao] : c.padrao]))
}

// Médias dos últimos 3 meses fechados (sem caixinha)
export function medias(transacoes, hoje = new Date()) {
  const meses = [1, 2, 3].map((i) => chaveMes(new Date(hoje.getFullYear(), hoje.getMonth() - i, 1, 12)))
  const alvo = new Set(meses)
  const por = Object.fromEntries(meses.map((m) => [m, { e: 0, s: 0 }]))

  for (const t of transacoes) {
    const m = chaveMes(t.data)

    if (!alvo.has(m) || t.categoria === "caixinha") continue

    if (t.tipo === "entrada") por[m].e += Math.round(t.valor * 100)
    else if (t.tipo === "saida") por[m].s += Math.round(t.valor * 100)
  }

  const usados = meses.filter((m) => por[m].e > 0 || por[m].s > 0)
  const n = usados.length

  if (n === 0) return { rendaMedia: 0, custoMensal: 0, sobraMedia: 0, meses: 0 }

  const e = usados.reduce((s, m) => s + por[m].e, 0) / n / 100
  const s = usados.reduce((s2, m) => s2 + por[m].s, 0) / n / 100

  return { rendaMedia: e, custoMensal: s, sobraMedia: Math.max(0, e - s), meses: n }
}

// ---------- Matemática financeira ----------

const mensal = (anualPct) => Math.pow(1 + anualPct / 100, 1 / 12) - 1

// Quanto guardar por mês para chegar em "meta" em n meses
export function aporteNecessario({ meta, guardado, meses, anualPct }) {
  const i = mensal(anualPct)
  const crescimento = Math.pow(1 + i, meses)
  const falta = meta - guardado * crescimento

  if (falta <= 0) return 0
  if (i === 0) return (meta - guardado) / meses

  return (falta * i) / (crescimento - 1)
}

// Em quantos meses chega na meta guardando "aporte" por mês (null se nunca)
export function mesesAteMeta({ meta, guardado, aporte, anualPct }) {
  if (guardado >= meta) return 0

  const i = mensal(anualPct)

  if (i === 0) return aporte > 0 ? Math.ceil((meta - guardado) / aporte) : null

  const topo = meta * i + aporte
  const base = guardado * i + aporte

  if (base <= 0 || topo <= 0) return null

  return Math.ceil(Math.log(topo / base) / Math.log(1 + i))
}

// Parcela fixa (tabela Price)
export function parcelaPrice(principal, meses, jurosMensalPct) {
  const i = jurosMensalPct / 100

  if (principal <= 0) return 0
  if (i === 0) return principal / meses

  return (principal * i) / (1 - Math.pow(1 + i, -meses))
}

// Tabela SAC: parcelas que começam maiores e diminuem
export function resumoSac(principal, meses, jurosMensalPct) {
  const i = jurosMensalPct / 100
  const amortizacao = principal / meses

  return {
    primeira: amortizacao + principal * i,
    ultima: amortizacao + amortizacao * i,
    total: principal + (i * principal * (meses + 1)) / 2
  }
}

// Patrimônio daqui a n meses
export function valorFuturo({ inicial, aporte, meses, anualPct }) {
  const i = mensal(anualPct)

  if (i === 0) return inicial + aporte * meses

  const crescimento = Math.pow(1 + i, meses)
  return inicial * crescimento + (aporte * (crescimento - 1)) / i
}

// ---------- Texto ----------

export function duracao(meses) {
  const anos = Math.floor(meses / 12)
  const resto = meses % 12
  const a = anos === 1 ? "1 ano" : `${anos} anos`
  const m = resto === 1 ? "1 mês" : `${resto} meses`

  if (anos === 0) return m
  return resto === 0 ? a : `${a} e ${m}`
}

const pct = (v) => `${(Math.round(v * 10) / 10).toString().replace(".", ",")}%`

function mesAno(meses, hoje) {
  const d = new Date(hoje.getFullYear(), hoje.getMonth() + meses, 1)
  return d.toLocaleDateString("pt-BR", { month: "long", year: "numeric" })
}

// ---------- Resultado de cada tipo ----------
// Devolve { erro } ou { destaque: {rotulo, valor}, linhas: [{rotulo, valor}], tabela?: {colunas, linhas}, notas: [] }

function calcularMeta(v, ctx, hoje) {
  const meta = num(v.valorMeta)
  const guardado = num(v.guardado || 0)
  const prazo = Math.round(num(v.prazo))
  const anual = num(v.rendimento || 0)

  if (!(meta > 0) || !(prazo > 0) || !(guardado >= 0) || !(anual >= 0)) {
    return { erro: "Preencha o valor da meta e o prazo em meses." }
  }

  const aporte = aporteNecessario({ meta, guardado, meses: prazo, anualPct: anual })
  const colocado = guardado + aporte * prazo
  const linhas = [
    { rotulo: "Você coloca no total", valor: brl(colocado) },
    { rotulo: "Rendimento estimado", valor: brl(Math.max(0, meta - colocado)) }
  ]

  if (aporte > 0 && ctx.sobraMedia > 0) {
    linhas.push({ rotulo: "Peso na sua sobra média", valor: pct((aporte / ctx.sobraMedia) * 100) })
  }

  const opcional = num(v.aporte)

  if (opcional > 0) {
    const m = mesesAteMeta({ meta, guardado, aporte: opcional, anualPct: anual })

    linhas.push({
      rotulo: `Guardando ${brl(opcional)} por mês`,
      valor: m === null ? "Não chega" : m === 0 ? "Você já chegou" : `${duracao(m)} (${mesAno(m, hoje)})`
    })
  }

  return {
    destaque: { rotulo: aporte === 0 ? "Você já atinge a meta" : "Guardar por mês", valor: brl(aporte) },
    linhas,
    notas: ["Não considera imposto nem inflação sobre o rendimento."]
  }
}

function calcularFinanciamento(v, ctx) {
  const bem = num(v.valorBem)
  const entrada = num(v.entrada || 0)
  const prazo = Math.round(num(v.prazo))
  const juros = num(v.juros || 0)
  const financiado = bem - entrada

  if (!(bem > 0) || !(entrada >= 0) || !(prazo > 0) || !(juros >= 0) || !(financiado > 0)) {
    return { erro: "Preencha o valor do bem, uma entrada menor que ele, o prazo e os juros." }
  }

  const price = parcelaPrice(financiado, prazo, juros)
  const sac = resumoSac(financiado, prazo, juros)
  const totalPrice = price * prazo

  const linhas = [
    { rotulo: "Valor financiado", valor: brl(financiado) },
    { rotulo: "Total pago (parcelas fixas)", valor: brl(totalPrice) },
    { rotulo: "Juros pagos (parcelas fixas)", valor: brl(totalPrice - financiado) },
    { rotulo: "Parcelas decrescentes (SAC)", valor: `${brl(sac.primeira)} até ${brl(sac.ultima)}` },
    { rotulo: "Juros pagos (SAC)", valor: brl(sac.total - financiado) }
  ]

  if (ctx.rendaMedia > 0) {
    linhas.push({ rotulo: "Parcela na sua renda média", valor: pct((price / ctx.rendaMedia) * 100) })
  }

  const prazos = [...new Set([prazo - 12, prazo, prazo + 12])].filter((p) => p >= 6 && p <= 480).sort((a, b) => a - b)

  const tabela = {
    colunas: ["Prazo", "Parcela", "Total pago", "Juros"],
    linhas: prazos.map((p) => {
      const parcela = parcelaPrice(financiado, p, juros)
      return [duracao(p) + (p === prazo ? " (escolhido)" : ""), brl(parcela), brl(parcela * p), brl(parcela * p - financiado)]
    })
  }

  return {
    destaque: { rotulo: "Parcela fixa", valor: brl(price) },
    linhas,
    tabela,
    notas: ["Não inclui seguros, taxas nem tarifas do banco. Peça a simulação oficial antes de fechar."]
  }
}

function calcularAposentadoria(v) {
  const atual = Math.round(num(v.idadeAtual))
  const alvo = Math.round(num(v.idadeAlvo))
  const patrimonio = num(v.patrimonio || 0)
  const aporte = num(v.aporte || 0)
  const real = num(v.rentabilidade || 0)
  const renda = num(v.renda)
  const retirada = num(v.retirada)

  if (!(atual > 0) || !(alvo > atual) || !(renda > 0) || !(retirada > 0) || !(patrimonio >= 0) || !(aporte >= 0) || !(real >= 0)) {
    return { erro: "Preencha a idade atual, uma idade alvo maior, a renda desejada e a retirada anual." }
  }

  const meses = (alvo - atual) * 12
  const precisa = (renda * 12) / (retirada / 100)
  const chega = valorFuturo({ inicial: patrimonio, aporte, meses, anualPct: real })
  const aporteIdeal = aporteNecessario({ meta: precisa, guardado: patrimonio, meses, anualPct: real })
  const mAteMeta = mesesAteMeta({ meta: precisa, guardado: patrimonio, aporte, anualPct: real })
  const idadeMeta = mAteMeta === null || atual + mAteMeta / 12 > 100 ? null : atual + mAteMeta / 12

  const linhas = [
    { rotulo: "Patrimônio necessário", valor: brl(precisa) },
    { rotulo: chega >= precisa ? "Sobra estimada" : "Falta estimada", valor: brl(Math.abs(chega - precisa)) },
    { rotulo: "Aporte mensal para chegar lá", valor: brl(aporteIdeal) },
    { rotulo: "Renda mensal com o que acumular", valor: brl((chega * (retirada / 100)) / 12) },
    {
      rotulo: "Com o aporte atual, você chega aos",
      valor: idadeMeta === null ? "Mais de 100 anos" : mAteMeta === 0 ? "Você já chegou" : `${Math.ceil(idadeMeta)} anos`
    }
  ]

  return {
    destaque: { rotulo: `Aos ${alvo} anos você teria`, valor: brl(chega) },
    linhas,
    notas: ["Valores em dinheiro de hoje (já descontada a inflação). É uma estimativa, não uma promessa."]
  }
}

export function calcularCenario(tipo, valores, ctx, hoje = new Date()) {
  if (tipo === "meta") return calcularMeta(valores, ctx, hoje)
  if (tipo === "financiamento") return calcularFinanciamento(valores, ctx)
  if (tipo === "aposentadoria") return calcularAposentadoria(valores)
  return { erro: "Tipo de simulação desconhecido." }
}

// ---------- Cenários salvos (vêm da nuvem) ----------

export function limparCenarios(bruto) {
  if (!Array.isArray(bruto)) return []

  const vistos = new Set()
  const validos = []

  for (const c of bruto) {
    if (
      c === null || typeof c !== "object" ||
      typeof c.id !== "string" || c.id === "" || c.id.length > 80 || vistos.has(c.id) ||
      !CAMPOS[c.tipo] || typeof c.nome !== "string" || !Number.isFinite(c.criadoEm) ||
      c.v === null || typeof c.v !== "object"
    ) {
      continue
    }

    const v = {}

    for (const campo of CAMPOS[c.tipo]) {
      const x = c.v[campo.id]
      v[campo.id] = typeof x === "string" ? x.slice(0, 20) : typeof x === "number" ? String(x) : ""
    }

    vistos.add(c.id)
    validos.push({ id: c.id, tipo: c.tipo, nome: c.nome.trim().slice(0, TAMANHO_NOME), v, criadoEm: c.criadoEm })
  }

  return validos.sort((a, b) => b.criadoEm - a.criadoEm).slice(0, MAX_CENARIOS)
}
