// Aparelhos onde a conta foi usada. Cada aparelho se registra no documento do
// usuário e atualiza o "último acesso". Dá para pedir que outro aparelho saia:
// ele percebe da próxima vez que o app estiver aberto (ou ao ser aberto) e sai.
//
// Atenção: isso NÃO derruba a sessão no servidor (o Firebase não permite isso
// sem um servidor próprio). Quem perdeu um aparelho deve também trocar a senha.

const DIA_MS = 24 * 60 * 60 * 1000
export const MAX_APARELHOS = 10
export const DIAS_SEM_USO = 90
export const INTERVALO_MS = 10 * 60 * 1000 // atualiza o "último acesso" a cada 10 min

// "Chrome no Windows", "Safari no iPhone"...
export function nomeDoAparelho(ua = "") {
  const u = String(ua)

  let sistema = "computador"
  if (/iPhone/i.test(u)) sistema = "iPhone"
  else if (/iPad/i.test(u)) sistema = "iPad"
  else if (/Android/i.test(u)) sistema = "Android"
  else if (/Windows/i.test(u)) sistema = "Windows"
  else if (/Mac OS X|Macintosh/i.test(u)) sistema = "Mac"
  else if (/CrOS/i.test(u)) sistema = "Chromebook"
  else if (/Linux/i.test(u)) sistema = "Linux"

  let navegador = "Navegador"
  if (/Edg\//i.test(u)) navegador = "Edge"
  else if (/OPR\/|Opera/i.test(u)) navegador = "Opera"
  else if (/SamsungBrowser/i.test(u)) navegador = "Samsung Internet"
  else if (/Firefox|FxiOS/i.test(u)) navegador = "Firefox"
  else if (/Chrome|CriOS/i.test(u)) navegador = "Chrome"
  else if (/Safari/i.test(u)) navegador = "Safari"

  return `${navegador} no ${sistema}`
}

// Aceita só aparelhos bem formados (vem da nuvem), do mais recente ao mais antigo
export function limparAparelhos(bruto) {
  if (!Array.isArray(bruto)) {
    return []
  }

  const vistos = new Set()
  const validos = []

  for (const a of bruto) {
    if (
      a === null || typeof a !== "object" ||
      typeof a.id !== "string" || a.id === "" || a.id.length > 80 || vistos.has(a.id) ||
      typeof a.nome !== "string" || !Number.isFinite(a.ultimo)
    ) {
      continue
    }

    vistos.add(a.id)

    validos.push({
      id: a.id,
      nome: a.nome.slice(0, 60),
      ultimo: a.ultimo,
      ...(Number.isFinite(a.sairEm) ? { sairEm: a.sairEm } : {})
    })
  }

  return validos.sort((x, y) => y.ultimo - x.ultimo).slice(0, MAX_APARELHOS)
}

// Registra (ou atualiza o último acesso de) este aparelho; some quem não aparece há 90 dias
export function registrar(lista, { id, nome, agora }) {
  const existente = lista.find((a) => a.id === id)
  const meu = { ...(existente || {}), id, nome, ultimo: agora }
  const limite = agora - DIAS_SEM_USO * DIA_MS

  return limparAparelhos([meu, ...lista.filter((a) => a.id !== id && a.ultimo >= limite)])
}

// Este aparelho foi mandado sair? (o pedido é mais novo que o último acesso dele)
export function deveSair(lista, id) {
  const meu = lista.find((a) => a.id === id)
  return Boolean(meu && Number.isFinite(meu.sairEm) && meu.sairEm > meu.ultimo)
}

// Pede a saída de um aparelho (nunca o próprio)
export function pedirSaida(lista, alvoId, meuId, agora) {
  return lista.map((a) => (a.id === alvoId && a.id !== meuId ? { ...a, sairEm: Math.max(agora, a.ultimo + 1) } : a))
}

export function pedirSaidaDosOutros(lista, meuId, agora) {
  return lista.map((a) => (a.id !== meuId ? { ...a, sairEm: Math.max(agora, a.ultimo + 1) } : a))
}

export function removerAparelho(lista, alvoId, meuId) {
  return lista.filter((a) => a.id !== alvoId || a.id === meuId)
}

// Depois de ver o pedido: marca como "visto" para não sair de novo no próximo login
export function consumirPedido(lista, id, agora) {
  return lista.map((a) => (a.id === id ? { ...a, ultimo: Math.max(agora, (a.sairEm || 0) + 1) } : a))
}

export function ultimoAcessoTexto(ultimo, agora) {
  const min = Math.floor((agora - ultimo) / 60000)

  if (min < 2) return "agora"
  if (min < 60) return `há ${min} min`

  const horas = Math.floor(min / 60)
  if (horas < 24) return `há ${horas} h`

  const dias = Math.floor(horas / 24)
  return dias === 1 ? "ontem" : `há ${dias} dias`
}
