// Histórico de alterações dos lançamentos.
// O app compara a lista de transações "de antes" com a "de agora" e guarda o
// que mudou: criou, editou (com o valor antigo e o novo) ou excluiu (com uma
// cópia, para dar para trazer de volta). Fica no documento do usuário, então
// aparece em todos os aparelhos.

import { brl } from "./formatar"
import { nomeIr } from "./ir"

export const MAX_ENTRADAS = 120
export const DIAS_GUARDADOS = 60
const LIMITE_INDIVIDUAL = 6 // acima disso (importar, limpar...) vira uma linha só
const DIA_MS = 24 * 60 * 60 * 1000

const CAMPOS = ["descricao", "valor", "tipo", "categoria", "data", "oculta", "etiquetas", "ir", "contaId", "cartaoId", "cliente"]

const NOMES_CAMPOS = {
  descricao: "descrição",
  valor: "valor",
  tipo: "tipo",
  categoria: "categoria",
  data: "data",
  oculta: "visibilidade",
  etiquetas: "etiquetas",
  ir: "imposto de renda",
  cliente: "cliente",
  contaId: "conta",
  cartaoId: "cartão"
}

// Valor comparável de um campo (null e "" contam como vazio)
function valorDoCampo(t, campo) {
  const v = t[campo]

  if (campo === "oculta") return v === true
  if (campo === "etiquetas") return Array.isArray(v) ? v.join(",") : ""
  if (v === undefined || v === null) return ""
  return v
}

function resumo(t) {
  return { tid: t.id, d: String(t.descricao ?? "").slice(0, 60), v: Number(t.valor) || 0, ti: t.tipo === "entrada" ? "entrada" : "saida" }
}

// Entradas novas do histórico, comparando duas listas de transações
export function diferencas(antes, depois, agora, gerarId) {
  const mapaAntes = new Map(antes.map((t) => [t.id, t]))
  const mapaDepois = new Map(depois.map((t) => [t.id, t]))
  const novas = []
  let criadas = 0
  let editadas = 0
  let excluidas = 0

  for (const t of depois) {
    const velha = mapaAntes.get(t.id)

    if (!velha) {
      criadas += 1
      novas.push({ id: gerarId(), t: agora, a: "criou", ...resumo(t) })
      continue
    }

    if (velha === t) continue

    const mud = []

    for (const campo of CAMPOS) {
      const a = valorDoCampo(velha, campo)
      const b = valorDoCampo(t, campo)

      if (a !== b) mud.push([campo, a, b])
    }

    if (mud.length > 0) {
      editadas += 1
      novas.push({ id: gerarId(), t: agora, a: "editou", ...resumo(t), mud })
    }
  }

  for (const t of antes) {
    if (!mapaDepois.has(t.id)) {
      excluidas += 1
      novas.push({ id: gerarId(), t: agora, a: "excluiu", ...resumo(t), snap: JSON.parse(JSON.stringify(t)) })
    }
  }

  if (novas.length > LIMITE_INDIVIDUAL) {
    return [{ id: gerarId(), t: agora, a: "varios", c: criadas, e: editadas, x: excluidas }]
  }

  return novas
}

// Entradas novas na frente; descarta as muito antigas e o excesso
export function adicionarEntradas(historico, novas, agora) {
  const limite = agora - DIAS_GUARDADOS * DIA_MS

  return [...novas, ...historico]
    .filter((e) => e.t >= limite)
    .slice(0, MAX_ENTRADAS)
}

const ACOES = new Set(["criou", "editou", "excluiu", "varios"])

// Aceita só entradas bem formadas (vem da nuvem)
export function limparHistorico(bruto) {
  if (!Array.isArray(bruto)) {
    return []
  }

  const vistos = new Set()
  const validas = []

  for (const e of bruto) {
    if (
      e === null || typeof e !== "object" ||
      typeof e.id !== "string" || e.id === "" || vistos.has(e.id) ||
      !Number.isFinite(e.t) || !ACOES.has(e.a)
    ) {
      continue
    }

    vistos.add(e.id)
    validas.push(e)
  }

  return validas.sort((a, b) => b.t - a.t).slice(0, MAX_ENTRADAS)
}

// Dá para desfazer? (edição ainda igual ao que foi gravado, ou exclusão ainda excluída)
export function podeReverter(entrada, transacoes) {
  const atual = transacoes.find((t) => t.id === entrada.tid)

  if (entrada.a === "excluiu") {
    return !atual && entrada.snap !== undefined
  }

  if (entrada.a === "editou" && atual) {
    return entrada.mud.some(([campo, antes, depois]) => valorDoCampo(atual, campo) === depois && antes !== depois)
  }

  return false
}

function aplicarCampo(t, campo, valor) {
  const copia = { ...t }

  if (campo === "oculta") {
    if (valor === true) copia.oculta = true
    else delete copia.oculta
  } else if (campo === "etiquetas") {
    if (valor === "") delete copia.etiquetas
    else copia.etiquetas = String(valor).split(",")
  } else if (valor === "" && (campo === "contaId" || campo === "cartaoId")) {
    delete copia[campo]
  } else {
    copia[campo] = valor
  }

  return copia
}

// Lista de transações depois de desfazer a entrada
export function reverter(transacoes, entrada) {
  if (!podeReverter(entrada, transacoes)) {
    return transacoes
  }

  if (entrada.a === "excluiu") {
    return [...transacoes, entrada.snap]
  }

  return transacoes.map((t) => {
    if (t.id !== entrada.tid) return t

    let copia = t

    for (const [campo, antes, depois] of entrada.mud) {
      if (valorDoCampo(t, campo) === depois) {
        copia = aplicarCampo(copia, campo, antes)
      }
    }

    return copia
  })
}

function textoDoValor(campo, v) {
  if (campo === "valor") return brl(Number(v))
  if (campo === "oculta") return v === true ? "oculta" : "visível"
  if (campo === "data") {
    const d = new Date(v)
    return Number.isNaN(d.getTime()) ? String(v) : d.toLocaleDateString("pt-BR")
  }
  if (campo === "tipo") return v === "entrada" ? "entrada" : "saída"
  if (campo === "ir") return v === "" ? "não dedutível" : nomeIr(v) || String(v)
  if (campo === "etiquetas") return v === "" ? "nenhuma" : String(v).split(",").map((x) => "#" + x).join(" ")
  return v === "" ? "vazio" : String(v)
}

function plural(n, um, varios) {
  return `${n} ${n === 1 ? um : varios}`
}

// { titulo, detalhe } para mostrar na lista
export function descrever(e) {
  if (e.a === "varios") {
    const partes = []

    if (e.c > 0) partes.push(plural(e.c, "criado", "criados"))
    if (e.e > 0) partes.push(plural(e.e, "editado", "editados"))
    if (e.x > 0) partes.push(plural(e.x, "excluído", "excluídos"))

    return { titulo: "Várias alterações de uma vez", detalhe: partes.join(", ") }
  }

  const nome = e.d || "Sem descrição"

  if (e.a === "criou") {
    return { titulo: `Criou "${nome}"`, detalhe: brl(e.v) }
  }

  if (e.a === "excluiu") {
    return { titulo: `Excluiu "${nome}"`, detalhe: brl(e.v) }
  }

  const detalhe = e.mud
    .map(([campo, antes, depois]) => `${NOMES_CAMPOS[campo] || campo}: ${textoDoValor(campo, antes)} → ${textoDoValor(campo, depois)}`)
    .join(" · ")

  return { titulo: `Editou "${nome}"`, detalhe }
}
