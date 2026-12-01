// Modo empreendedor (MEI / autônomo): perfil "Meu negócio" dentro do mesmo app.
// Lançamentos do negócio têm perfil: "negocio" (sem o campo = pessoal).
// Receita = entradas do negócio; custos = saídas do negócio.

import { chaveMes } from "./formatar"

export const LIMITE_MEI_PADRAO = 81000
export const LIMITE_CLIENTE = 40
export const SEM_CLIENTE = "Sem cliente"
export const PERCENTUAL_ATENCAO = 0.8

export const NEGOCIO_PADRAO = { limiteMei: LIMITE_MEI_PADRAO, dasValor: 0, dasDia: 20, nome: "" }

const centavos = (v) => Math.round(v * 100)
const reais = (c) => c / 100

export function perfilDe(t) {
  return t && t.perfil === "negocio" ? "negocio" : "pessoal"
}

export function ehNegocio(t) {
  return perfilDe(t) === "negocio"
}

export function limparPerfil(p) {
  return p === "negocio" ? "negocio" : "pessoal"
}

export function limparCliente(c) {
  if (typeof c !== "string") return ""

  return c.replace(/\s+/g, " ").trim().slice(0, LIMITE_CLIENTE)
}

function numeroPositivo(v, max) {
  const n = typeof v === "string" ? Number(v.replace(",", ".")) : v

  if (typeof n !== "number" || !Number.isFinite(n) || n < 0) return 0

  return Math.min(Math.round(n * 100) / 100, max)
}

// Aceita só configuração bem formada (vale também para dados da nuvem/backup)
export function limparNegocio(bruto) {
  const b = bruto && typeof bruto === "object" && !Array.isArray(bruto) ? bruto : {}

  const limite = numeroPositivo(b.limiteMei, 100000000)
  const dia = Math.floor(Number(b.dasDia))

  return {
    limiteMei: limite > 0 ? limite : LIMITE_MEI_PADRAO,
    dasValor: numeroPositivo(b.dasValor, 1000000),
    dasDia: dia >= 1 && dia <= 31 ? dia : NEGOCIO_PADRAO.dasDia,
    nome: typeof b.nome === "string" ? b.nome.trim().slice(0, 40) : ""
  }
}

// Só o que é do negócio e conta nos números (guardar em caixinha não conta)
export function doNegocio(transacoes) {
  return transacoes.filter((t) => !t.oculta && ehNegocio(t) && t.categoria !== "caixinha")
}

export function faturamentoDoAno(transacoes, ano) {
  let total = 0

  for (const t of doNegocio(transacoes)) {
    if (t.tipo === "entrada" && chaveMes(t.data).startsWith(`${ano}-`)) {
      total += centavos(t.valor)
    }
  }

  return reais(total)
}

// situacao: "ok" | "atencao" (80% ou mais) | "estourou"
export function statusMei(faturado, limite) {
  const lim = limite > 0 ? limite : LIMITE_MEI_PADRAO
  const pct = faturado / lim

  return {
    pct,
    restante: Math.max(0, reais(centavos(lim) - centavos(faturado))),
    excedente: Math.max(0, reais(centavos(faturado) - centavos(lim))),
    situacao: pct > 1 ? "estourou" : pct >= PERCENTUAL_ATENCAO ? "atencao" : "ok"
  }
}

// Receita por cliente no ano (ou só no mês, se mes for 1 a 12), do maior para o menor.
// Entradas sem cliente ficam juntas no fim, como "Sem cliente".
export function rankingClientes(transacoes, ano, mes = null) {
  const prefixo = mes ? `${ano}-${String(mes).padStart(2, "0")}` : `${ano}-`
  const mapa = new Map()
  let semNome = { total: 0, qtd: 0 }

  for (const t of doNegocio(transacoes)) {
    if (t.tipo !== "entrada" || !chaveMes(t.data).startsWith(prefixo)) continue

    const nome = limparCliente(t.cliente)
    const c = centavos(t.valor)

    if (!nome) {
      semNome = { total: semNome.total + c, qtd: semNome.qtd + 1 }
      continue
    }

    // Mesmo cliente com maiúsculas diferentes conta junto
    const chave = nome.toLocaleLowerCase("pt-BR")
    const atual = mapa.get(chave) || { cliente: nome, total: 0, qtd: 0 }

    mapa.set(chave, { cliente: atual.cliente, total: atual.total + c, qtd: atual.qtd + 1 })
  }

  const lista = [...mapa.values()]
    .sort((a, b) => b.total - a.total || a.cliente.localeCompare(b.cliente, "pt-BR"))
    .map((x) => ({ cliente: x.cliente, total: reais(x.total), qtd: x.qtd }))

  if (semNome.qtd > 0) {
    lista.push({ cliente: SEM_CLIENTE, total: reais(semNome.total), qtd: semNome.qtd, semCliente: true })
  }

  return lista
}

// Nomes de clientes já usados (para sugerir ao digitar), mais frequentes primeiro
export function clientesUsados(transacoes) {
  const mapa = new Map()

  for (const t of transacoes) {
    if (t.oculta || !ehNegocio(t) || t.tipo !== "entrada") continue

    const nome = limparCliente(t.cliente)

    if (!nome) continue

    const chave = nome.toLocaleLowerCase("pt-BR")
    const atual = mapa.get(chave) || { nome, qtd: 0 }

    mapa.set(chave, { nome: atual.nome, qtd: atual.qtd + 1 })
  }

  return [...mapa.values()]
    .sort((a, b) => b.qtd - a.qtd || a.nome.localeCompare(b.nome, "pt-BR"))
    .map((x) => x.nome)
}

// Lucro real mês a mês: receita - custos. Sempre 12 linhas (jan a dez).
export function lucroPorMes(transacoes, ano) {
  const linhas = Array.from({ length: 12 }, (_, i) => ({
    mes: i + 1,
    chave: `${ano}-${String(i + 1).padStart(2, "0")}`,
    receita: 0,
    custos: 0
  }))

  for (const t of doNegocio(transacoes)) {
    const chave = chaveMes(t.data)

    if (!chave.startsWith(`${ano}-`)) continue

    const linha = linhas[Number(chave.slice(5, 7)) - 1]

    if (t.tipo === "entrada") linha.receita += centavos(t.valor)
    else if (t.tipo === "saida") linha.custos += centavos(t.valor)
  }

  return linhas.map((l) => ({
    mes: l.mes,
    chave: l.chave,
    receita: reais(l.receita),
    custos: reais(l.custos),
    lucro: reais(l.receita - l.custos)
  }))
}

export function totaisDoAno(linhas) {
  let receita = 0
  let custos = 0

  for (const l of linhas) {
    receita += centavos(l.receita)
    custos += centavos(l.custos)
  }

  return { receita: reais(receita), custos: reais(custos), lucro: reais(receita - custos) }
}

// Próximo vencimento do DAS. Dia 31 em mês curto cai no último dia do mês.
export function proximoDas(dia, hoje = new Date()) {
  const base = new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate())

  function noMes(ano, mes) {
    const ultimo = new Date(ano, mes + 1, 0).getDate()

    return new Date(ano, mes, Math.min(dia, ultimo))
  }

  let data = noMes(base.getFullYear(), base.getMonth())

  if (data < base) {
    data = noMes(base.getFullYear(), base.getMonth() + 1)
  }

  return {
    data,
    chave: chaveMes(data),
    dias: Math.round((data - base) / 86400000)
  }
}

export const DIAS_AVISO_DAS = 5

// Avisos do modo empreendedor (usam todos os lançamentos do negócio, qualquer que seja o perfil aberto)
export function avisosDoNegocio(transacoes, negocio, hoje = new Date()) {
  const cfg = limparNegocio(negocio)
  const avisos = []
  const temNegocio = transacoes.some((t) => !t.oculta && ehNegocio(t))
  const reaisBrl = (v) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })

  if (!temNegocio && cfg.dasValor <= 0) return avisos

  const ano = hoje.getFullYear()
  const st = statusMei(faturamentoDoAno(transacoes, ano), cfg.limiteMei)

  if (st.situacao === "estourou") {
    avisos.push({
      id: `mei-estourou-${ano}`,
      nivel: "urgente",
      tipo: "negocio",
      titulo: "Faturamento acima do limite do MEI",
      texto: `Você já faturou ${reaisBrl(faturamentoDoAno(transacoes, ano))} em ${ano}, ${reaisBrl(st.excedente)} acima do limite de ${reaisBrl(cfg.limiteMei)}. Vale falar com um contador sobre o enquadramento.`,
      destino: "negocio",
      ordem: -50
    })
  } else if (st.situacao === "atencao") {
    avisos.push({
      id: `mei-perto-${ano}`,
      nivel: "alerta",
      tipo: "negocio",
      titulo: "Perto do limite do MEI",
      texto: `Você usou ${Math.round(st.pct * 100)}% do limite de ${reaisBrl(cfg.limiteMei)} em ${ano}. Restam ${reaisBrl(st.restante)}.`,
      destino: "negocio",
      ordem: 20
    })
  }

  if (cfg.dasValor > 0 || temNegocio) {
    const das = proximoDas(cfg.dasDia, hoje)

    if (das.dias <= DIAS_AVISO_DAS) {
      const quando = das.dias === 0 ? "hoje" : das.dias === 1 ? "amanhã" : `em ${das.dias} dias`
      const valor = cfg.dasValor > 0 ? ` Valor: ${reaisBrl(cfg.dasValor)}.` : ""

      avisos.push({
        id: `das-${das.chave}`,
        nivel: das.dias <= 1 ? "urgente" : "alerta",
        tipo: "negocio",
        titulo: `DAS do MEI vence ${quando}`,
        texto: `Vencimento dia ${String(das.data.getDate()).padStart(2, "0")}/${String(das.data.getMonth() + 1).padStart(2, "0")}.${valor}`,
        destino: "negocio",
        ordem: das.dias
      })
    }
  }

  return avisos
}
