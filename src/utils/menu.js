// Estilo do menu no celular (a escolha fica salva só neste aparelho).
// "curva": opções em fila curva saindo do botão; "folha": painel com as opções em grade.

export const ESTILOS_MENU = [
  { id: "curva", nome: "Em curva", texto: "As opções sobem em arco a partir do botão." },
  { id: "folha", nome: "Em grade", texto: "Um painel com todas as telas lado a lado." },
  { id: "barra", nome: "Barra embaixo", texto: "Barra fixa com as telas principais e o botão + no centro." }
]

export const ESTILO_MENU_PADRAO = "curva"

// Qualquer coisa guardada que não seja um estilo conhecido vira o padrão
export function limparEstiloMenu(valor) {
  return ESTILOS_MENU.some((e) => e.id === valor) ? valor : ESTILO_MENU_PADRAO
}

// Posição de cada opção na lista do celular: k = quantas opções existem abaixo dela
// (o Adicionar fica por último, perto do polegar) e dx = o quanto ela desvia para
// a direita para formar a curva.
export function posicoesMenu(abas) {
  const ordem = [...abas.filter((a) => !a.destaque), ...abas.filter((a) => a.destaque)]
  const mapa = {}

  ordem.forEach((aba, i) => {
    const k = ordem.length - 1 - i
    mapa[aba.id] = { k, dx: Math.round(46 * Math.sin((Math.min(k, 7) / 7) * Math.PI * 0.9)) }
  })

  return mapa
}

// Roda do menu em curva: só algumas opções aparecem de uma vez (as do meio da roda) e o
// resto entra ao rolar, como uma engrenagem. "pos" é o item que está no centro da roda
// (pode ser fracionado enquanto o dedo arrasta); i é o índice da opção.
export const ALTURA_ITEM_RODA = 58
export const ITENS_NA_RODA = 5

export function limitesDaRoda(total, visiveis = ITENS_NA_RODA) {
  const meio = (visiveis - 1) / 2

  // Lista curta demais para rolar: fica fixa no meio
  if (total <= visiveis) {
    const centro = (total - 1) / 2
    return { min: centro, max: centro }
  }

  return { min: meio, max: total - 1 - meio }
}

export function prenderRoda(pos, total, visiveis = ITENS_NA_RODA) {
  const { min, max } = limitesDaRoda(total, visiveis)

  return Math.min(max, Math.max(min, pos))
}

// Onde desenhar a opção i: y (px, de cima para baixo), dx (desvio para a direita, forma o arco),
// escala e opacidade. Quanto mais longe do centro, mais ela recua e some.
export function posicaoRoda(i, pos, visiveis = ITENS_NA_RODA) {
  const d = i - pos
  const ad = Math.abs(d)
  const opacidade = ad <= 2 ? 1 - ad * 0.07 : Math.max(0, (3.3 - ad) / 1.3) * 0.86

  return {
    y: Math.round((visiveis * ALTURA_ITEM_RODA - ALTURA_ITEM_RODA) / 2 + d * ALTURA_ITEM_RODA),
    dx: Math.round(44 * Math.cos(Math.min(ad, 3) * 0.5)),
    escala: Math.round((1 - Math.min(ad, 3) * 0.05) * 100) / 100,
    opacidade: Math.round(opacidade * 100) / 100,
    clicavel: ad <= 2.6
  }
}

// Estilo "barra": quais telas ficam na barra e quais vão para o botão "Mais".
// Esquerda: Início e Transações. Centro: o botão de destaque (Adicionar). Direita: Gráficos.
// O resto (Caixinhas, Contas, Planejar, Avisos, Perfil...) abre pelo "Mais".
const NA_BARRA = ["inicio", "transacoes", "graficos"]

export function dividirBarra(abas) {
  const centro = abas.find((a) => a.destaque) ?? null
  const principais = NA_BARRA.map((id) => abas.find((a) => a.id === id)).filter(Boolean)

  return {
    esquerda: principais.slice(0, 2),
    centro,
    direita: principais.slice(2),
    mais: abas.filter((a) => a !== centro && !NA_BARRA.includes(a.id))
  }
}
