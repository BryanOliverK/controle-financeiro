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
