// Função da Vercel: recebe o link de um produto e devolve título, preço e foto.
// Por que existe: o navegador não pode ler a página de outra loja (bloqueio de segurança),
// então este pequeno servidor lê a página e entrega só o que o app precisa.
//
// Proteções: só http/https, recusa endereços internos (localhost, redes privadas),
// tempo máximo de 6 s, tamanho máximo da página e da foto, e só atende o próprio site.

import dns from "node:dns/promises"
import net from "node:net"

const TEMPO_MS = 6000
const MAX_PAGINA = 1_500_000
const MAX_FOTO = 1_200_000
const MAX_SALTOS = 3

// ---------- Segurança: nunca visitar endereços internos ----------

function ipPrivado(ip) {
  if (net.isIPv6(ip)) {
    const baixo = ip.toLowerCase()
    return baixo === "::1" || baixo === "::" || baixo.startsWith("fc") || baixo.startsWith("fd") || baixo.startsWith("fe80") || baixo.startsWith("::ffff:127.") || baixo.startsWith("::ffff:10.") || baixo.startsWith("::ffff:192.168.")
  }

  const [a, b] = ip.split(".").map(Number)

  return (
    a === 0 || a === 10 || a === 127 ||
    (a === 100 && b >= 64 && b <= 127) ||
    (a === 169 && b === 254) ||
    (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && b === 168) ||
    a >= 224
  )
}

async function garantirPublico(url) {
  const host = url.hostname.replace(/^\[|\]$/g, "")

  if (!host || host === "localhost" || host.endsWith(".local") || host.endsWith(".internal")) {
    throw new Error("endereço não permitido")
  }

  const enderecos = net.isIP(host) ? [{ address: host }] : await dns.lookup(host, { all: true })

  if (enderecos.length === 0 || enderecos.some((e) => ipPrivado(e.address))) {
    throw new Error("endereço não permitido")
  }
}

// ---------- Baixar com limites ----------

async function baixar(urlInicial, { maximo, aceitar }) {
  let url = new URL(urlInicial)

  for (let salto = 0; salto <= MAX_SALTOS; salto++) {
    if (url.protocol !== "https:" && url.protocol !== "http:") throw new Error("link inválido")

    await garantirPublico(url)

    const resposta = await fetch(url, {
      redirect: "manual",
      signal: AbortSignal.timeout(TEMPO_MS),
      headers: {
        "user-agent": "Mozilla/5.0 (compatible; ControleFinanceiroBot/1.0)",
        accept: aceitar,
        "accept-language": "pt-BR,pt;q=0.9"
      }
    })

    if (resposta.status >= 300 && resposta.status < 400 && resposta.headers.get("location")) {
      url = new URL(resposta.headers.get("location"), url)
      continue
    }

    if (!resposta.ok) throw new Error(`a loja respondeu ${resposta.status}`)

    const tipo = resposta.headers.get("content-type") || ""
    const partes = []
    let total = 0

    for await (const parte of resposta.body) {
      total += parte.length
      if (total > maximo) break
      partes.push(parte)
    }

    return { buffer: Buffer.concat(partes), tipo, url: url.href }
  }

  throw new Error("redirecionamentos demais")
}

// ---------- Ler os dados da página ----------

function decodificar(texto) {
  return String(texto || "")
    .replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'")
    .replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&nbsp;/g, " ")
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
    .replace(/\s+/g, " ").trim()
}

function meta(html, chaves) {
  for (const chave of chaves) {
    const a = new RegExp(`<meta[^>]+(?:property|name|itemprop)=["']${chave}["'][^>]*content=["']([^"']*)["']`, "i").exec(html)
    const b = new RegExp(`<meta[^>]+content=["']([^"']*)["'][^>]*(?:property|name|itemprop)=["']${chave}["']`, "i").exec(html)
    const achado = (a && a[1]) || (b && b[1])
    if (achado) return decodificar(achado)
  }
  return ""
}

// "1.299,90" | "1299.90" | "R$ 299" -> número
export function lerPreco(bruto) {
  if (typeof bruto === "number") return Number.isFinite(bruto) && bruto > 0 ? bruto : 0

  let t = String(bruto ?? "").replace(/[^\d.,]/g, "")
  if (!t) return 0

  const ponto = t.lastIndexOf("."), virgula = t.lastIndexOf(",")

  if (ponto >= 0 && virgula >= 0) {
    t = ponto > virgula ? t.replace(/,/g, "") : t.replace(/\./g, "").replace(",", ".")
  } else if (virgula >= 0) {
    t = t.replace(",", ".")
  } else if (ponto >= 0 && t.length - ponto - 1 === 3 && t.indexOf(".") === ponto) {
    t = t.replace(".", "")   // "1.299" é mil duzentos e noventa e nove
  }

  const n = Number(t)
  return Number.isFinite(n) && n > 0 && n < 1_000_000_000 ? Math.round(n * 100) / 100 : 0
}

function noProduto(no) {
  if (!no || typeof no !== "object") return null
  if (Array.isArray(no)) { for (const x of no) { const r = noProduto(x); if (r) return r } return null }

  const tipo = [].concat(no["@type"] || []).join(" ")

  if (/Product/i.test(tipo)) return no
  if (no["@graph"]) return noProduto(no["@graph"])

  return null
}

function precoDeOferta(oferta) {
  if (!oferta) return 0
  if (Array.isArray(oferta)) {
    const precos = oferta.map(precoDeOferta).filter((p) => p > 0)
    return precos.length ? Math.min(...precos) : 0
  }
  return lerPreco(oferta.price ?? oferta.lowPrice ?? oferta.priceSpecification?.price ?? oferta.offers?.price)
}

export function extrair(html) {
  const resultado = { titulo: "", preco: 0, foto: "" }

  for (const m of html.matchAll(/<script[^>]+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)) {
    try {
      const produto = noProduto(JSON.parse(m[1].trim()))
      if (!produto) continue

      resultado.titulo ||= decodificar(produto.name)
      resultado.preco ||= precoDeOferta(produto.offers)
      const img = Array.isArray(produto.image) ? produto.image[0] : produto.image
      resultado.foto ||= typeof img === "string" ? img : img?.url || ""
    } catch { /* JSON da página quebrado: segue para o próximo */ }
  }

  resultado.titulo ||= meta(html, ["og:title", "twitter:title"]) || decodificar((/<title[^>]*>([\s\S]*?)<\/title>/i.exec(html) || [])[1])
  resultado.preco ||= lerPreco(meta(html, ["product:price:amount", "og:price:amount", "price", "twitter:data1"]))
  resultado.foto ||= meta(html, ["og:image", "og:image:secure_url", "twitter:image"])

  return resultado
}

// ---------- Resposta ----------

function responder(res, status, corpo) {
  res.status(status).setHeader("cache-control", "no-store").json(corpo)
}

export default async function handler(req, res) {
  // Só atende o próprio site (evita que outros sites usem esta função de graça)
  const origem = req.headers.origin || req.headers.referer || ""

  if (origem) {
    try {
      if (new URL(origem).host !== req.headers.host && !/localhost|127\.0\.0\.1/.test(origem)) {
        return responder(res, 403, { ok: false, erro: "origem não permitida" })
      }
    } catch {
      return responder(res, 403, { ok: false, erro: "origem inválida" })
    }
  }

  if (req.method !== "GET") return responder(res, 405, { ok: false, erro: "método não permitido" })

  const alvo = String(req.query?.url || "")

  if (!alvo || alvo.length > 800) return responder(res, 400, { ok: false, erro: "link ausente" })

  try {
    const pagina = await baixar(alvo, { maximo: MAX_PAGINA, aceitar: "text/html,application/xhtml+xml" })
    const html = pagina.buffer.toString("utf8")
    const dados = extrair(html)

    let foto = ""

    if (dados.foto) {
      try {
        const img = await baixar(new URL(dados.foto, pagina.url).href, { maximo: MAX_FOTO, aceitar: "image/*" })
        if (/^image\/(jpeg|png|webp|gif)/i.test(img.tipo) && img.buffer.length > 200 && img.buffer.length < MAX_FOTO) {
          foto = `data:${img.tipo.split(";")[0]};base64,${img.buffer.toString("base64")}`
        }
      } catch { /* sem foto: o resto continua valendo */ }
    }

    const achou = Boolean(dados.titulo || dados.preco || foto)

    return responder(res, 200, {
      ok: achou,
      titulo: dados.titulo.slice(0, 120),
      preco: dados.preco,
      foto,
      loja: new URL(pagina.url).hostname.replace(/^www\./, ""),
      ...(achou ? {} : { erro: "não encontrei dados do produto nessa página" })
    })
  } catch (erro) {
    return responder(res, 200, { ok: false, erro: erro instanceof Error ? erro.message : "falha ao ler o link" })
  }
}
