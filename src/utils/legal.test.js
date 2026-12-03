import { describe, expect, it } from "vitest"
import { ATUALIZADO_EM, PRIVACIDADE, TERMOS } from "./legal"

describe("textos legais", () => {
  it("toda seção tem título e algum texto", () => {
    for (const s of [...TERMOS, ...PRIVACIDADE]) {
      expect(typeof s.titulo).toBe("string")
      expect(s.titulo.length > 0).toBe(true)
      expect(Array.isArray(s.texto) && s.texto.length > 0).toBe(true)
      for (const t of s.texto) expect(typeof t).toBe("string")
      if (s.lista) for (const l of s.lista) expect(typeof l).toBe("string")
    }
  })

  it("títulos não se repetem dentro de cada texto (são usados como chave)", () => {
    for (const lista of [TERMOS, PRIVACIDADE]) {
      const titulos = lista.map((s) => s.titulo)
      expect(new Set(titulos).size).toBe(titulos.length)
    }
  })

  it("a data de atualização está no formato dd/mm/aaaa", () => {
    expect(/^\d{2}\/\d{2}\/\d{4}$/.test(ATUALIZADO_EM)).toBe(true)
  })
})
