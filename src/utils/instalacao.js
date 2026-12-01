// Ajuda para instalar o app (PWA): descobre o aparelho e diz os passos certos.

// "ios" | "android" | "computador"
export function plataformaDe(userAgent = "", toquesMax = 0) {
  const ua = String(userAgent)

  // iPad novo se apresenta como Mac, mas tem tela de toque
  if (/iPhone|iPad|iPod/i.test(ua) || (/Macintosh/i.test(ua) && toquesMax > 1)) return "ios"
  if (/Android/i.test(ua)) return "android"

  return "computador"
}

export function passosDeInstalacao(plataforma) {
  if (plataforma === "ios") {
    return [
      "Abra este endereço no Safari (em outros navegadores o iPhone não instala).",
      "Toque no botão Compartilhar (o quadrado com a seta para cima).",
      "Role e toque em \"Adicionar à Tela de Início\", depois em \"Adicionar\"."
    ]
  }

  if (plataforma === "android") {
    return [
      "Abra este endereço no Chrome.",
      "Toque nos três pontinhos no canto de cima.",
      "Toque em \"Instalar app\" (ou \"Adicionar à tela inicial\")."
    ]
  }

  return [
    "No Chrome ou Edge, procure o ícone de instalar na barra de endereço (à direita).",
    "Ou abra o menu do navegador e escolha \"Instalar Controle Financeiro\".",
    "Depois ele abre numa janela própria, como um aplicativo."
  ]
}

export function estaInstalado() {
  try {
    return window.matchMedia("(display-mode: standalone)").matches || window.navigator.standalone === true
  } catch {
    return false
  }
}
