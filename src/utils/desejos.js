// Desejos: a lista de coisas que a pessoa quer comprar (o "carrinho").
// Cada item tem nome, preço, link, foto reduzida e um estado:
//   quero    ainda não comprei
//   comprei  comprei (e, se quis, já virou saída no saldo)
//   desisti  pensei melhor e não comprei
// Tudo aqui é lógica pura (sem tela), então dá para testar.

import { arredondar } from "./formatar"
import { statusOrcamento } from "./orcamentos"

export const MAX_DESEJOS = 40
export const LIMITE_NOME_DESEJO = 60
export const LIMITE_NOTA_DESEJO = 120
export const LIMITE_LINK = 500
export const PRECO_MAXIMO = 1000000000
export const ESPERA_DIAS = 7
// A foto é guardada dentro do documento do usuário, então precisa ser pequena
export const LIMITE_FOTO_DESEJO = 12000
// Quantas leituras de preço ficam guardadas por item (a mais antiga sai primeiro)
export const MAX_HISTORICO = 30

const MS_DIA = 24 * 60 * 60 * 1000
const PREFIXO_FOTO = "data:image/jpeg;base64,"

export const ESTADOS_DESEJO = ["quero", "comprei", "desisti"]

// ---------- Textos e link ----------

export function limparTexto(bruto, limite) {
  return typeof bruto === "string" ? bruto.replace(/\s+/g, " ").trim().slice(0, limite) : ""
}

// Aceita "amazon.com.br/produto" (acrescenta https://) e só devolve links http/https
export function limparLink(bruto) {
  if (typeof bruto !== "string") return ""

  let texto = bruto.trim()

  if (!texto || texto.length > LIMITE_LINK || /\s/.test(texto)) return ""

  if (!/^[a-z][a-z0-9+.-]*:/i.test(texto)) {
    texto = "https://" + texto
  }

  try {
    const url = new URL(texto)

    if (url.protocol !== "https:" && url.protocol !== "http:") return ""
    if (!url.hostname.includes(".")) return ""

    return url.href
  } catch {
    return ""
  }
}

const LOJAS = {
  amazon: "Amazon",
  mercadolivre: "Mercado Livre",
  shopee: "Shopee",
  magazineluiza: "Magalu",
  magalu: "Magalu",
  americanas: "Americanas",
  aliexpress: "AliExpress",
  kabum: "KaBuM!",
  casasbahia: "Casas Bahia",
  pontofrio: "Ponto",
  shein: "Shein",
  netshoes: "Netshoes",
  centauro: "Centauro",
  fastshop: "Fast Shop",
  carrefour: "Carrefour",
  extra: "Extra",
  submarino: "Submarino",
  zattini: "Zattini",
  dafiti: "Dafiti",
  olx: "OLX"
}

// "https://www.amazon.com.br/dp/123" -> "Amazon". Sem loja conhecida, usa o nome do site.
export function lojaDoLink(link) {
  const limpo = limparLink(link)

  if (!limpo) return ""

  const partes = new URL(limpo).hostname.replace(/^www\./, "").split(".")
  // tira o final (.com, .com.br, .net...) para achar o nome
  const nucleo = partes.length > 2 && partes[partes.length - 2].length <= 3 ? partes[partes.length - 3] : partes[partes.length - 2]

  if (!nucleo) return ""

  return LOJAS[nucleo.toLowerCase()] || nucleo.charAt(0).toUpperCase() + nucleo.slice(1)
}

// ---------- Foto ----------

export function fotoDesejoValida(valor) {
  return (
    typeof valor === "string" &&
    valor.startsWith(PREFIXO_FOTO) &&
    valor.length > PREFIXO_FOTO.length &&
    valor.length <= LIMITE_FOTO_DESEJO &&
    /^[A-Za-z0-9+/]+={0,2}$/.test(valor.slice(PREFIXO_FOTO.length))
  )
}

// ---------- Preço e validação ----------

export function limparPreco(bruto) {
  const n = typeof bruto === "string" ? Number(bruto.replace(",", ".")) : Number(bruto)

  return Number.isFinite(n) && n > 0 && n <= PRECO_MAXIMO ? arredondar(n) : 0
}

// Mensagem de erro, ou "" se pode salvar
export function validarDesejo({ nome, preco, link }) {
  if (!limparTexto(nome, LIMITE_NOME_DESEJO)) return "Dê um nome para o item."

  if (!limparPreco(preco)) return "Informe o preço (maior que zero)."

  if (typeof link === "string" && link.trim() !== "" && !limparLink(link)) {
    return "Esse link não parece válido. Cole o endereço completo da página do produto."
  }

  return ""
}

// ---------- Histórico de preço ----------
// Cada leitura é { d: "2026-12-05", p: 299.9 }, uma por dia (a do mesmo dia é substituída).

const DIA_ISO = /^\d{4}-\d{2}-\d{2}$/

export function limparHistorico(bruto) {
  if (!Array.isArray(bruto)) return []

  const porDia = new Map()

  for (const h of bruto) {
    if (!h || typeof h !== "object" || typeof h.d !== "string" || !DIA_ISO.test(h.d)) continue

    const p = limparPreco(h.p)

    if (p) porDia.set(h.d, p)
  }

  return [...porDia.entries()]
    .sort((a, b) => a[0].localeCompare(b[0]))
    .slice(-MAX_HISTORICO)
    .map(([d, p]) => ({ d, p }))
}

function diaLocal(data) {
  const z = (n) => String(n).padStart(2, "0")

  return `${data.getFullYear()}-${z(data.getMonth() + 1)}-${z(data.getDate())}`
}

// Guarda o preço de hoje no histórico (sem mexer no preço do item)
export function registrarPreco(d, preco, agora = new Date()) {
  const p = limparPreco(preco)

  if (!p) return d

  const hoje = diaLocal(agora)
  const antes = (d.historico || []).filter((h) => h.d !== hoje)

  return { ...d, historico: limparHistorico([...antes, { d: hoje, p }]) }
}

// Atualiza o preço do item e registra a leitura. Se ainda não há histórico, começa com o preço antigo.
export function atualizarPreco(d, novoPreco, agora = new Date()) {
  const p = limparPreco(novoPreco)

  if (!p) return d

  let base = d

  if (!(d.historico || []).length) {
    base = { ...d, historico: [{ d: diaLocal(new Date(d.criadoEm || agora)), p: d.preco }] }
  }

  return { ...registrarPreco(base, p, agora), preco: p }
}

// Variação desde a primeira leitura: { de, para, pct } ou null se não mudou / sem dados
export function variacaoPreco(d) {
  const h = d?.historico || []

  if (h.length < 2) return null

  const de = h[0].p
  const para = h[h.length - 1].p

  if (de === para) return null

  return { de, para, pct: Math.round(((para - de) / de) * 100) }
}

// Menor preço já visto
export function menorPreco(d) {
  const h = d?.historico || []

  return h.length ? Math.min(...h.map((x) => x.p)) : 0
}

// ---------- Limpeza (vale também para nuvem) ----------

function dataIso(bruto) {
  if (typeof bruto !== "string") return ""
  const t = new Date(bruto).getTime()
  return Number.isFinite(t) ? new Date(t).toISOString() : ""
}

function limparCompra(bruto) {
  if (!bruto || typeof bruto !== "object") return null

  const valor = limparPreco(bruto.valor)
  const data = dataIso(bruto.data)

  if (!valor || !data) return null

  const ids = Array.isArray(bruto.transacaoIds)
    ? bruto.transacaoIds.filter((id) => typeof id === "string" && id.length > 0 && id.length <= 60).slice(0, 60)
    : []

  return { valor, data, transacaoIds: ids }
}

export function limparDesejos(bruto) {
  if (!Array.isArray(bruto)) return []

  const vistos = new Set()
  const limpos = []

  for (const d of bruto) {
    if (!d || typeof d !== "object") continue

    const id = typeof d.id === "string" ? d.id.slice(0, 60) : ""
    const nome = limparTexto(d.nome, LIMITE_NOME_DESEJO)
    const preco = limparPreco(d.preco)

    if (!id || vistos.has(id) || !nome || !preco) continue

    vistos.add(id)

    const estado = ESTADOS_DESEJO.includes(d.estado) ? d.estado : "quero"
    const link = limparLink(d.link)
    const nota = limparTexto(d.nota, LIMITE_NOTA_DESEJO)
    const criadoEm = dataIso(d.criadoEm) || new Date(0).toISOString()
    const esperarAte = dataIso(d.esperarAte)
    const compra = estado === "comprei" ? limparCompra(d.compra) : null
    const resolvidoEm = estado !== "quero" ? dataIso(d.resolvidoEm) : ""
    const historico = limparHistorico(d.historico)

    limpos.push({
      id,
      nome,
      preco,
      estado,
      categoria: typeof d.categoria === "string" && d.categoria.length <= 40 ? d.categoria : "outros",
      criadoEm,
      ...(link ? { link } : {}),
      ...(fotoDesejoValida(d.foto) ? { foto: d.foto } : {}),
      ...(nota ? { nota } : {}),
      ...(d.perfil === "negocio" ? { perfil: "negocio" } : {}),
      ...(esperarAte && estado === "quero" ? { esperarAte } : {}),
      ...(compra ? { compra } : {}),
      ...(resolvidoEm ? { resolvidoEm } : {}),
      ...(historico.length ? { historico } : {})
    })

    if (limpos.length >= MAX_DESEJOS * 3) break
  }

  return limpos
}

export const perfilDoDesejo = (d) => (d && d.perfil === "negocio" ? "negocio" : "pessoal")

// ---------- Criar e mudar de estado ----------

export function criarDesejo({ nome, preco, link, foto, nota, categoria, esperar, perfil }, id, agora = new Date()) {
  const linkLimpo = limparLink(link)
  const notaLimpa = limparTexto(nota, LIMITE_NOTA_DESEJO)

  return {
    id,
    nome: limparTexto(nome, LIMITE_NOME_DESEJO),
    preco: limparPreco(preco),
    estado: "quero",
    categoria: categoria || "outros",
    criadoEm: agora.toISOString(),
    ...(linkLimpo ? { link: linkLimpo } : {}),
    ...(fotoDesejoValida(foto) ? { foto } : {}),
    ...(notaLimpa ? { nota: notaLimpa } : {}),
    ...(perfil === "negocio" ? { perfil: "negocio" } : {}),
    ...(esperar ? { esperarAte: new Date(agora.getTime() + ESPERA_DIAS * MS_DIA).toISOString() } : {}),
    historico: [{ d: diaLocal(agora), p: limparPreco(preco) }]
  }
}

export function podeAdicionar(lista, perfil) {
  return lista.filter((d) => perfilDoDesejo(d) === perfil && d.estado === "quero").length < MAX_DESEJOS
}

// Dias que faltam na espera (0 = acabou ou não há espera)
export function diasDeEspera(d, agora = new Date()) {
  if (!d || d.estado !== "quero" || !d.esperarAte) return 0

  const falta = new Date(d.esperarAte).getTime() - agora.getTime()

  return falta > 0 ? Math.ceil(falta / MS_DIA) : 0
}

// A espera acabou: hora de perguntar "ainda quer?"
export function esperaAcabou(d, agora = new Date()) {
  return Boolean(d && d.estado === "quero" && d.esperarAte && new Date(d.esperarAte).getTime() <= agora.getTime())
}

export function marcarComprado(d, { valor, data, transacaoIds = [] }, agora = new Date()) {
  const { esperarAte: _esperar, ...resto } = d // eslint-disable-line no-unused-vars

  return {
    ...resto,
    estado: "comprei",
    resolvidoEm: agora.toISOString(),
    compra: { valor: limparPreco(valor) || d.preco, data: new Date(data).toISOString(), transacaoIds }
  }
}

export function desfazerCompra(d) {
  const { compra: _compra, resolvidoEm: _res, ...resto } = d // eslint-disable-line no-unused-vars

  return { ...resto, estado: "quero" }
}

export function marcarDesistido(d, agora = new Date()) {
  const { esperarAte: _esperar, ...resto } = d // eslint-disable-line no-unused-vars

  return { ...resto, estado: "desisti", resolvidoEm: agora.toISOString() }
}

export function retomar(d) {
  const { resolvidoEm: _res, ...resto } = d // eslint-disable-line no-unused-vars

  return { ...resto, estado: "quero" }
}

// "Continuar esperando": mais 7 dias a partir de agora
export function esperarMais(d, agora = new Date()) {
  return { ...d, esperarAte: new Date(agora.getTime() + ESPERA_DIAS * MS_DIA).toISOString() }
}

// ---------- Totais ----------

export function totaisDesejos(lista) {
  let quero = 0
  let qtdQuero = 0
  let comprado = 0
  let evitado = 0
  let qtdEvitado = 0

  for (const d of lista) {
    const centavos = Math.round(d.preco * 100)

    if (d.estado === "quero") {
      quero += centavos
      qtdQuero += 1
    } else if (d.estado === "comprei") {
      comprado += Math.round((d.compra ? d.compra.valor : d.preco) * 100)
    } else if (d.estado === "desisti") {
      evitado += centavos
      qtdEvitado += 1
    }
  }

  return { quero: quero / 100, qtdQuero, comprado: comprado / 100, evitado: evitado / 100, qtdEvitado }
}

// ---------- Simulação: "e se eu comprar?" ----------
// itens: [{ valor, categoria }]. Tudo opcional, menos saldoHoje.
// gastoMes: quanto já saiu no mês; gastoCategoria(cat): quanto saiu na categoria.

export function simularCompra({ itens, saldoHoje, saldoPrevisto = null, gastoMes = 0, metaGasto = 0, orcamentos = {}, gastoCategoria = () => 0 }) {
  const total = arredondar(itens.reduce((s, i) => s + Math.round(i.valor * 100), 0) / 100)
  const saldoDepois = arredondar(saldoHoje - total)
  const previstoDepois = saldoPrevisto === null ? null : arredondar(saldoPrevisto - total)

  const meta = metaGasto > 0
    ? { antes: statusOrcamento(gastoMes, metaGasto), depois: statusOrcamento(arredondar(gastoMes + total), metaGasto) }
    : null

  // Orçamentos das categorias dos itens (soma o que cada categoria recebe)
  const porCategoria = new Map()

  for (const i of itens) {
    porCategoria.set(i.categoria, (porCategoria.get(i.categoria) || 0) + Math.round(i.valor * 100))
  }

  const orcamentosAfetados = []

  for (const [categoria, centavos] of porCategoria) {
    const limite = Number(orcamentos[categoria])

    if (limite > 0) {
      const antes = gastoCategoria(categoria)

      orcamentosAfetados.push({
        categoria,
        limite,
        antes: statusOrcamento(antes, limite),
        depois: statusOrcamento(arredondar(antes + centavos / 100), limite)
      })
    }
  }

  const niveis = [meta?.depois?.nivel, ...orcamentosAfetados.map((o) => o.depois.nivel)].filter(Boolean)

  let veredito = "cabe"

  if (saldoDepois < 0 || niveis.includes("estourado")) {
    veredito = "estoura"
  } else if ((previstoDepois !== null && previstoDepois < 0) || niveis.includes("alerta")) {
    veredito = "aperta"
  }

  return { total, saldoDepois, previstoDepois, meta, orcamentosAfetados, veredito }
}
