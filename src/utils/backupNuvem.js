// Cópias automáticas na nuvem: uma por mês (guardadas em
// usuarios/{uid}/backups/{id}), mantendo só as mais recentes.

export const MANTER = 6
export const TAMANHO_MAXIMO = 900_000 // o Firestore aceita ~1 MB por documento

const MES_MS = 31 * 24 * 60 * 60 * 1000

export function chaveMesDe(ms) {
  const d = new Date(ms)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`
}

// Só os campos que a tela usa (a lista não carrega o conteúdo inteiro)
export function limparListaBackups(bruta) {
  if (!Array.isArray(bruta)) {
    return []
  }

  return bruta
    .filter((b) => b && typeof b.id === "string" && Number.isFinite(b.criadoEm))
    .map((b) => ({ id: b.id, criadoEm: b.criadoEm, qtd: Number.isFinite(b.qtd) ? b.qtd : 0, manual: b.manual === true }))
    .sort((a, b) => b.criadoEm - a.criadoEm)
}

// Precisa criar a cópia automática? (nenhuma neste mês e já existem lançamentos)
export function precisaBackup(lista, agora, quantidadeDeLancamentos) {
  if (quantidadeDeLancamentos <= 0) {
    return false
  }

  const mes = chaveMesDe(agora)
  return !lista.some((b) => chaveMesDe(b.criadoEm) === mes)
}

// Ids a apagar para ficar só com as MANTER mais novas
export function idsParaApagar(lista, manter = MANTER) {
  return limparListaBackups(lista).slice(manter).map((b) => b.id)
}

// Texto do backup; null se for grande demais para um documento
export function serializar(conteudo) {
  const texto = JSON.stringify(conteudo)
  return texto.length <= TAMANHO_MAXIMO ? texto : null
}

// Há mais de ~1 mês sem baixar um arquivo de backup?
export function backupManualAtrasado(ultimoMs, agora, quantidadeDeLancamentos) {
  if (quantidadeDeLancamentos < 5) {
    return false
  }

  return !Number.isFinite(ultimoMs) || agora - ultimoMs > MES_MS
}
