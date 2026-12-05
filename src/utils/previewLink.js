// Pede ao servidor (api/preview, na Vercel) os dados de um produto a partir do link.
// Nunca lança erro: sempre devolve { ok, titulo, preco, foto, loja, erro }.

import { limparLink, lojaDoLink } from "./desejos"

const MENSAGENS = {
  semLink: "Cole o endereço completo da página do produto.",
  rede: "Não consegui falar com o servidor agora. Preencha à mão ou tente de novo.",
  naoEncontrou: "Essa loja não deixou o app ler o link. Preencha à mão."
}

// Diz qual loja recusou, o que fazer agora e onde costuma funcionar
export function avisoLojaBloqueou(link) {
  const loja = lojaDoLink(link)
  const quem = loja ? `O ${loja}` : "Essa loja"

  return `${quem} bloqueia a leitura automática. Preencha à mão: o link fica salvo e o histórico de preço funciona igual. Mercado Livre, Kabum e Magalu costumam dar certo.`
}

// Converte "data:image/..." em arquivo para reaproveitar a redução de foto do app
export async function arquivoDeDataUrl(dataUrl) {
  const resposta = await fetch(dataUrl)
  const blob = await resposta.blob()

  return new File([blob], "produto", { type: blob.type || "image/jpeg" })
}

export async function buscarPreview(link, buscar = globalThis.fetch) {
  const limpo = limparLink(link)

  if (!limpo) {
    return { ok: false, erro: MENSAGENS.semLink }
  }

  try {
    const resposta = await buscar(`/api/preview?url=${encodeURIComponent(limpo)}`, { headers: { accept: "application/json" } })
    const tipo = resposta.headers?.get?.("content-type") || ""

    // No computador (npm run dev) a função não existe: volta a página em vez de JSON
    if (!resposta.ok || !tipo.includes("json")) {
      return { ok: false, erro: MENSAGENS.rede }
    }

    const dados = await resposta.json()

    if (!dados || !dados.ok) {
      return { ok: false, erro: avisoLojaBloqueou(limpo) }
    }

    return {
      ok: true,
      titulo: typeof dados.titulo === "string" ? dados.titulo : "",
      preco: Number(dados.preco) > 0 ? Number(dados.preco) : 0,
      foto: typeof dados.foto === "string" && dados.foto.startsWith("data:image/") ? dados.foto : "",
      loja: typeof dados.loja === "string" ? dados.loja : ""
    }
  } catch {
    return { ok: false, erro: MENSAGENS.rede }
  }
}
