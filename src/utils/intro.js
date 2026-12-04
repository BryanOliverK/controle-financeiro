// Regras da intro que aparece depois de entrar no app (sem React, para dar para testar).

// Quanto tempo a intro fica na tela, no mínimo, para dar tempo de ver a animação
export const INTRO_MINIMA_MS = 3200

// "Bom dia", "Boa tarde" ou "Boa noite" conforme a hora
export function saudacao(data = new Date()) {
  const hora = data.getHours()

  if (hora >= 5 && hora < 12) return "Bom dia"
  if (hora >= 12 && hora < 18) return "Boa tarde"
  return "Boa noite"
}
