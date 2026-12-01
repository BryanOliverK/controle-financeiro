import { describe, it, expect } from "vitest"
import { passosDeInstalacao, plataformaDe } from "./instalacao"

describe("instalação do app", () => {
  it("reconhece o aparelho", () => {
    expect(plataformaDe("Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X)")).toBe("ios")
    expect(plataformaDe("Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15)", 5)).toBe("ios")
    expect(plataformaDe("Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15)", 0)).toBe("computador")
    expect(plataformaDe("Mozilla/5.0 (Linux; Android 14; Pixel 7)")).toBe("android")
    expect(plataformaDe("")).toBe("computador")
  })

  it("cada aparelho tem 3 passos", () => {
    for (const p of ["ios", "android", "computador"]) {
      expect(passosDeInstalacao(p)).toHaveLength(3)
    }
  })
})
