import { describe, expect, it } from "vitest"
import { INTRO_MINIMA_MS, saudacao } from "./intro"

const as = (h, m = 0) => new Date(2026, 10, 29, h, m)

describe("saudacao", () => {
  it("de manhã", () => {
    expect(saudacao(as(5))).toBe("Bom dia")
    expect(saudacao(as(11, 59))).toBe("Bom dia")
  })

  it("à tarde", () => {
    expect(saudacao(as(12))).toBe("Boa tarde")
    expect(saudacao(as(17, 59))).toBe("Boa tarde")
  })

  it("à noite e de madrugada", () => {
    expect(saudacao(as(18))).toBe("Boa noite")
    expect(saudacao(as(23, 30))).toBe("Boa noite")
    expect(saudacao(as(0))).toBe("Boa noite")
    expect(saudacao(as(4, 59))).toBe("Boa noite")
  })

  it("sem argumento usa a hora de agora", () => {
    expect(["Bom dia", "Boa tarde", "Boa noite"].includes(saudacao())).toBe(true)
  })

  it("a intro tem um tempo mínimo razoável", () => {
    expect(INTRO_MINIMA_MS >= 1500 && INTRO_MINIMA_MS <= 4000).toBe(true)
  })
})
