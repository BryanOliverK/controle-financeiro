import { describe, expect, it } from "vitest"
import {
  PASSOS, TOTAL_PASSOS, CAIXINHA_META, curvaAporte, deveConvidar, demoRapido, dividirConta,
  escolhaValida, guardarNaCaixinha, limitarPasso, nivelMeta, projetarAporte, vereditoCompra
} from "./tutorial"

describe("passos do tutorial", () => {
  it("têm id único, título, texto e três pontos", () => {
    const ids = PASSOS.map((p) => p.id)
    expect(new Set(ids).size).toBe(ids.length)

    for (const p of PASSOS) {
      expect(p.titulo.length > 5).toBe(true)
      expect(p.texto.length > 30).toBe(true)
      expect(p.pontos).toHaveLength(3)
      // quem tem tela de destino também tem o rótulo do botão
      expect(Boolean(p.aba)).toBe(Boolean(p.rotuloAba))
    }

    expect(TOTAL_PASSOS).toBe(PASSOS.length)
  })

  it("só apontam para telas que existem no app", () => {
    const telas = ["inicio", "transacoes", "graficos", "caixinhas", "contas", "planejar", "relatorios", "futuro", "grupos", "desejos", "negocio", "avisos", "nova", "perfil"]
    for (const p of PASSOS) if (p.aba) expect(telas).toContain(p.aba)
  })

  it("limitarPasso segura o índice dentro da lista", () => {
    expect(limitarPasso(-3)).toBe(0)
    expect(limitarPasso(99)).toBe(TOTAL_PASSOS - 1)
    expect(limitarPasso("2")).toBe(2)
    expect(limitarPasso(NaN)).toBe(0)
    expect(limitarPasso(undefined)).toBe(0)
  })
})

describe("exemplo: lançamento em uma frase", () => {
  it("entende saída com categoria e etiqueta", () => {
    const r = demoRapido("mercado 85 #casa")
    expect([r.ok, r.tipo, r.valor, r.etiquetas]).toEqual([true, "saida", 85, ["casa"]])
    expect(typeof r.categoria).toBe("string")
  })

  it("entende entrada com +", () => {
    const r = demoRapido("+ salário 3000")
    expect([r.ok, r.tipo, r.valor]).toEqual([true, "entrada", 3000])
  })

  it("explica quando falta o valor ou o texto", () => {
    expect(demoRapido("mercado")).toEqual({ ok: false, motivo: "sem-valor" })
    expect(demoRapido("")).toEqual({ ok: false, motivo: "vazio" })
    expect(demoRapido(null).ok).toBe(false)
  })
})

describe("exemplos numéricos", () => {
  it("meta muda de nível em 80% e 100%", () => {
    expect(nivelMeta(10)).toBe("ok")
    expect(nivelMeta(79.9)).toBe("ok")
    expect(nivelMeta(80)).toBe("alerta")
    expect(nivelMeta(100)).toBe("estourado")
    expect(nivelMeta(120)).toBe("estourado")
  })

  it("caixinha sobe de 100 em 100 e para na meta", () => {
    let s = 0
    for (let i = 0; i < 15; i++) s = guardarNaCaixinha(s)
    expect(s).toBe(CAIXINHA_META)
    expect(guardarNaCaixinha(-50)).toBe(100)
  })

  it("veredito da compra: cabe, aperta ou estoura", () => {
    expect(vereditoCompra(500, 1800)).toBe("cabe")
    expect(vereditoCompra(1200, 1800)).toBe("aperta")
    expect(vereditoCompra(1800, 1800)).toBe("aperta")
    expect(vereditoCompra(1801, 1800)).toBe("estoura")
  })

  it("dividir a conta não perde centavos", () => {
    expect(dividirConta(100, 3)).toEqual([33.34, 33.33, 33.33])
    expect(dividirConta(120, 4)).toEqual([30, 30, 30, 30])
    const partes = dividirConta(199.99, 7)
    expect(Math.round(partes.reduce((a, b) => a + b, 0) * 100)).toBe(19999)
    expect(dividirConta(50, 0)).toEqual([50])
    expect(dividirConta(-5, 2)).toEqual([0, 0])
  })

  it("aporte com juros cresce mais que a soma simples", () => {
    expect(projetarAporte(0)).toBe(0)
    expect(projetarAporte(1) > 300 * 12).toBe(true)
    expect(projetarAporte(10) > projetarAporte(5)).toBe(true)
    expect(curvaAporte(3)).toHaveLength(4)
    expect(curvaAporte(3)[0]).toBe(0)
  })
})

describe("convite do tutorial", () => {
  const ok = { escolha: "", logado: true, sincronizado: true, bloqueado: false, ocupado: false }

  it("aparece só para quem ainda não escolheu", () => {
    expect(deveConvidar(ok)).toBe(true)
    expect(deveConvidar({ ...ok, escolha: "visto" })).toBe(false)
    expect(deveConvidar({ ...ok, escolha: "adiado" })).toBe(false)
    expect(deveConvidar({ ...ok, escolha: "lixo" })).toBe(true)
  })

  it("espera o app estar livre", () => {
    expect(deveConvidar({ ...ok, logado: false })).toBe(false)
    expect(deveConvidar({ ...ok, sincronizado: false })).toBe(false)
    expect(deveConvidar({ ...ok, bloqueado: true })).toBe(false)
    expect(deveConvidar({ ...ok, ocupado: true })).toBe(false)
  })

  it("escolhaValida ignora valores desconhecidos", () => {
    expect(escolhaValida("visto")).toBe("visto")
    expect(escolhaValida(5)).toBe("")
  })
})
