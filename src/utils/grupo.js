// Grupos de despesas divididas (casal, república, viagem): regras puras, sem Firebase.
// Valores em reais com 2 casas; as contas são feitas em centavos para somar certinho.

export const MAX_MEMBROS = 8
export const MAX_NOME_GRUPO = 40
export const MAX_NOME_MEMBRO = 30
export const MAX_DESCRICAO = 60
export const VALIDADE_CONVITE_MS = 7 * 24 * 60 * 60 * 1000

// Sem 0/O, 1/I/L para ninguém errar ao digitar o código
const ALFABETO = "ABCDEFGHJKMNPQRSTUVWXYZ23456789"

const centavos = (v) => Math.round(Number(v) * 100)
const reais = (c) => c / 100

export function limparTexto(t, max) {
  return typeof t === "string" ? t.replace(/\s+/g, " ").trim().slice(0, max) : ""
}

export const limparNomeGrupo = (t) => limparTexto(t, MAX_NOME_GRUPO)
export const limparNomeMembro = (t) => limparTexto(t, MAX_NOME_MEMBRO)
export const limparDescricao = (t) => limparTexto(t, MAX_DESCRICAO)

// ---------- Código de convite ----------

export function gerarCodigo(aleatorio = (n) => crypto.getRandomValues(new Uint8Array(n))) {
  const bytes = aleatorio(8)
  let codigo = ""

  for (let i = 0; i < 8; i++) {
    codigo += ALFABETO[bytes[i] % ALFABETO.length]
  }

  return codigo
}

// Deixa o que a pessoa digitou no formato do código (maiúsculas, sem traço nem espaço)
export function limparCodigo(t) {
  return typeof t === "string" ? t.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 8) : ""
}

export function codigoValido(t) {
  const c = limparCodigo(t)

  return c.length === 8 && [...c].every((ch) => ALFABETO.includes(ch))
}

export function formatarCodigo(t) {
  const c = limparCodigo(t)

  return c.length > 4 ? `${c.slice(0, 4)}-${c.slice(4)}` : c
}

export function conviteVencido(convite, agora = Date.now()) {
  return !convite || typeof convite.expira !== "number" || convite.expira <= agora
}

// ---------- Divisão ----------

// Divide o valor entre as pessoas; os centavos que sobram vão para as primeiras da lista
export function dividirIgual(valor, uids) {
  const total = centavos(valor)
  const n = uids.length

  if (!(total > 0) || n === 0) return null

  const base = Math.floor(total / n)
  const resto = total - base * n
  const divisao = {}

  uids.forEach((uid, i) => {
    divisao[uid] = reais(base + (i < resto ? 1 : 0))
  })

  return divisao
}

// pct: { uid: percentual }. Precisa somar 100 (com folga de 0,01).
export function dividirPercentual(valor, pct) {
  const total = centavos(valor)
  const uids = Object.keys(pct)
  const soma = uids.reduce((s, u) => s + Number(pct[u] || 0), 0)

  if (!(total > 0) || uids.length === 0 || Math.abs(soma - 100) > 0.01) return null
  if (uids.some((u) => !(Number(pct[u]) >= 0))) return null

  // Maior resto: cada um recebe o piso e os centavos que faltam vão para quem tem a maior sobra
  const partes = uids.map((u) => {
    const exato = (total * Number(pct[u])) / 100

    return { u, piso: Math.floor(exato + 1e-9), sobra: exato - Math.floor(exato + 1e-9) }
  })

  let faltam = total - partes.reduce((s, p) => s + p.piso, 0)

  for (const p of [...partes].sort((a, b) => b.sobra - a.sobra)) {
    if (faltam <= 0) break
    p.piso += 1
    faltam -= 1
  }

  const divisao = {}

  partes.forEach((p) => { divisao[p.u] = reais(p.piso) })

  return divisao
}

// ---------- Lançamentos do grupo ----------

// Despesa nova (já limpa). Devolve null se algo estiver errado.
export function montarDespesa({ id, descricao, valor, pagoPor, divisao, data, criadoPor }, membros) {
  const desc = limparDescricao(descricao)
  const total = centavos(valor)

  if (!id || !desc || !(total > 0) || total > 100000000) return null
  if (!membros.includes(pagoPor) || !divisao || typeof divisao !== "object") return null

  const uids = Object.keys(divisao)

  if (uids.length === 0 || uids.some((u) => !membros.includes(u))) return null

  const partes = uids.map((u) => centavos(divisao[u]))

  if (partes.some((p) => !(p >= 0)) || partes.reduce((s, p) => s + p, 0) !== total) return null

  return {
    id,
    tipo: "despesa",
    descricao: desc,
    valor: reais(total),
    pagoPor,
    divisao: Object.fromEntries(uids.map((u, i) => [u, reais(partes[i])])),
    data: typeof data === "string" ? data : new Date().toISOString(),
    criadoPor: criadoPor || pagoPor
  }
}

// Acerto: "de" pagou "para" (quita dívida)
export function montarAcerto({ id, de, para, valor, data, criadoPor }, membros) {
  const total = centavos(valor)

  if (!id || de === para || !membros.includes(de) || !membros.includes(para) || !(total > 0) || total > 100000000) {
    return null
  }

  return {
    id,
    tipo: "acerto",
    de,
    para,
    valor: reais(total),
    data: typeof data === "string" ? data : new Date().toISOString(),
    criadoPor: criadoPor || de
  }
}

// Lê o que veio da nuvem com cuidado: ignora o que não tiver o formato certo
export function limparLancamentos(lista) {
  if (!Array.isArray(lista)) return []

  const ok = []

  for (const x of lista) {
    if (!x || typeof x !== "object" || typeof x.id !== "string") continue

    if (x.tipo === "acerto") {
      if (typeof x.de === "string" && typeof x.para === "string" && x.de !== x.para && centavos(x.valor) > 0) {
        ok.push({ id: x.id, tipo: "acerto", de: x.de, para: x.para, valor: reais(centavos(x.valor)), data: String(x.data || ""), criadoPor: String(x.criadoPor || "") })
      }

      continue
    }

    if (!x.divisao || typeof x.divisao !== "object" || typeof x.pagoPor !== "string" || !(centavos(x.valor) > 0)) continue

    const divisao = {}

    for (const [u, v] of Object.entries(x.divisao)) {
      if (centavos(v) >= 0) divisao[u] = reais(centavos(v))
    }

    ok.push({
      id: x.id,
      tipo: "despesa",
      descricao: limparDescricao(x.descricao) || "Despesa",
      valor: reais(centavos(x.valor)),
      pagoPor: x.pagoPor,
      divisao,
      data: String(x.data || ""),
      criadoPor: String(x.criadoPor || "")
    })
  }

  return ok.sort((a, b) => (a.data < b.data ? 1 : a.data > b.data ? -1 : 0))
}

// ---------- Saldos ----------

// Saldo de cada pessoa: positivo = tem a receber, negativo = deve.
export function calcularSaldos(lancamentos, membros) {
  const c = Object.fromEntries(membros.map((u) => [u, 0]))

  for (const l of lancamentos) {
    if (l.tipo === "acerto") {
      if (l.de in c) c[l.de] += centavos(l.valor)
      if (l.para in c) c[l.para] -= centavos(l.valor)
      continue
    }

    if (l.pagoPor in c) c[l.pagoPor] += centavos(l.valor)

    for (const [u, v] of Object.entries(l.divisao || {})) {
      if (u in c) c[u] -= centavos(v)
    }
  }

  return Object.fromEntries(Object.entries(c).map(([u, v]) => [u, reais(v)]))
}

// Transferências simples para zerar tudo: quem deve paga a quem tem a receber
export function sugerirAcertos(saldos) {
  const devedores = []
  const credores = []

  for (const [u, v] of Object.entries(saldos)) {
    const c = centavos(v)

    if (c < 0) devedores.push({ u, c: -c })
    else if (c > 0) credores.push({ u, c })
  }

  devedores.sort((a, b) => b.c - a.c)
  credores.sort((a, b) => b.c - a.c)

  const passos = []
  let i = 0
  let j = 0

  while (i < devedores.length && j < credores.length) {
    const valor = Math.min(devedores[i].c, credores[j].c)

    passos.push({ de: devedores[i].u, para: credores[j].u, valor: reais(valor) })
    devedores[i].c -= valor
    credores[j].c -= valor

    if (devedores[i].c === 0) i++
    if (credores[j].c === 0) j++
  }

  return passos
}

// Quanto cada um já pagou e quanto era a parte dele (só despesas, sem acertos)
export function totaisPorMembro(lancamentos, membros) {
  const pago = Object.fromEntries(membros.map((u) => [u, 0]))
  const parte = Object.fromEntries(membros.map((u) => [u, 0]))

  for (const l of lancamentos) {
    if (l.tipo === "acerto") continue

    if (l.pagoPor in pago) pago[l.pagoPor] += centavos(l.valor)

    for (const [u, v] of Object.entries(l.divisao || {})) {
      if (u in parte) parte[u] += centavos(v)
    }
  }

  return {
    pago: Object.fromEntries(Object.entries(pago).map(([u, v]) => [u, reais(v)])),
    parte: Object.fromEntries(Object.entries(parte).map(([u, v]) => [u, reais(v)]))
  }
}

export function totalGasto(lancamentos) {
  return reais(lancamentos.reduce((s, l) => (l.tipo === "acerto" ? s : s + centavos(l.valor)), 0))
}

// Ao excluir a conta: quem é o último membro do grupo e criou ele apaga o grupo; senão só sai.
// (As regras só deixam o criador apagar o grupo; os outros continuam com ele.)
export function planoDeSaida({ uids = [], uid, criador }) {
  const outros = uids.filter((u) => u !== uid)

  return outros.length === 0 && criador === uid ? "excluir" : "sair"
}
