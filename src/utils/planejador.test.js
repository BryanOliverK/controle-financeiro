import { describe, it, expect } from "vitest"
import {
  aporteNecessario, calcularCenario, duracao, limparCenarios, medias, mesesAteMeta, num,
  parcelaPrice, resumoSac, valoresIniciais, valorFuturo
} from "./planejador"

const r2 = (x) => Math.round(x * 100) / 100
const ctx = { rendimentoAnual: 10, patrimonio: 5000, sobraMedia: 1000, custoMensal: 3000, rendaMedia: 4000 }
const hoje = new Date(2026, 10, 15, 12)

describe("num", () => {
  it("entende vírgula, ponto e milhar", () => {
    expect(num("1.234,56")).toBe(1234.56)
    expect(num("1234.56")).toBe(1234.56)
    expect(num("12,5")).toBe(12.5)
    expect(num(7)).toBe(7)
  })
  it("vazio e lixo viram NaN", () => {
    expect(Number.isNaN(num(""))).toBe(true)
    expect(Number.isNaN(num("abc"))).toBe(true)
    expect(Number.isNaN(num(undefined))).toBe(true)
  })
})

describe("aporteNecessario", () => {
  it("sem rendimento é a divisão simples", () => {
    expect(aporteNecessario({ meta: 12000, guardado: 0, meses: 12, anualPct: 0 })).toBe(1000)
    expect(aporteNecessario({ meta: 12000, guardado: 2000, meses: 10, anualPct: 0 })).toBe(1000)
  })
  it("com rendimento precisa de menos e fecha a conta", () => {
    const a = aporteNecessario({ meta: 12000, guardado: 0, meses: 12, anualPct: 12 })
    expect(a < 1000).toBe(true)
    const fim = valorFuturo({ inicial: 0, aporte: a, meses: 12, anualPct: 12 })
    expect(r2(fim)).toBe(12000)
  })
  it("quem já tem o bastante não precisa guardar", () => {
    expect(aporteNecessario({ meta: 1000, guardado: 5000, meses: 12, anualPct: 5 })).toBe(0)
  })
})

describe("mesesAteMeta", () => {
  it("sem rendimento", () => {
    expect(mesesAteMeta({ meta: 12000, guardado: 0, aporte: 1000, anualPct: 0 })).toBe(12)
    expect(mesesAteMeta({ meta: 12000, guardado: 0, aporte: 0, anualPct: 0 })).toBe(null)
  })
  it("com rendimento chega antes", () => {
    expect(mesesAteMeta({ meta: 12000, guardado: 0, aporte: 900, anualPct: 0 })).toBe(14)
    expect(mesesAteMeta({ meta: 12000, guardado: 0, aporte: 900, anualPct: 12 })).toBe(13)
  })
  it("já chegou", () => {
    expect(mesesAteMeta({ meta: 100, guardado: 200, aporte: 0, anualPct: 5 })).toBe(0)
  })
  it("sem aporte e com rendimento ainda cresce", () => {
    const m = mesesAteMeta({ meta: 2000, guardado: 1000, aporte: 0, anualPct: 12 })
    expect(m > 0).toBe(true)
  })
})

describe("financiamento", () => {
  it("parcela Price conhecida", () => {
    expect(r2(parcelaPrice(10000, 12, 1))).toBe(888.49)
    expect(r2(parcelaPrice(12000, 12, 0))).toBe(1000)
  })
  it("SAC: primeira maior que a última e total de juros menor que no Price", () => {
    const s = resumoSac(10000, 12, 1)
    expect(r2(s.primeira)).toBe(933.33)
    expect(r2(s.ultima)).toBe(841.67)
    expect(s.total < parcelaPrice(10000, 12, 1) * 12).toBe(true)
  })
  it("resultado completo e tabela de prazos", () => {
    const r = calcularCenario("financiamento", { valorBem: "50000", entrada: "10000", prazo: "48", juros: "1,5" }, ctx, hoje)
    expect(r.erro).toBe(undefined)
    expect(r.destaque.rotulo).toBe("Parcela fixa")
    expect(r.tabela.linhas.length).toBe(3)
    expect(r.tabela.linhas[1][0].includes("escolhido")).toBe(true)
    expect(r.linhas.some((l) => l.rotulo.includes("renda média"))).toBe(true)
  })
  it("entrada maior que o bem dá erro", () => {
    expect(calcularCenario("financiamento", { valorBem: "1000", entrada: "2000", prazo: "12", juros: "1" }, ctx, hoje).erro).toBeTruthy()
  })
  it("prazos fora do limite saem da tabela", () => {
    const r = calcularCenario("financiamento", { valorBem: "10000", entrada: "0", prazo: "12", juros: "1" }, ctx, hoje)
    expect(r.tabela.linhas.length).toBe(2)
  })
})

describe("meta", () => {
  it("calcula o aporte e o rendimento", () => {
    const r = calcularCenario("meta", { valorMeta: "12000", guardado: "0", prazo: "12", rendimento: "0", aporte: "" }, ctx, hoje)
    expect(r.destaque.valor.replace(/\s/g, " ").includes("1.000,00")).toBe(true)
    expect(r.linhas.some((l) => l.rotulo === "Peso na sua sobra média" && l.valor === "100%")).toBe(true)
  })
  it("com aporte informado mostra quando chega", () => {
    const r = calcularCenario("meta", { valorMeta: "12000", guardado: "0", prazo: "24", rendimento: "0", aporte: "500" }, ctx, hoje)
    expect(r.linhas.some((l) => l.rotulo.startsWith("Guardando") && l.valor.includes("2 anos"))).toBe(true)
  })
  it("campos vazios dão erro, não NaN", () => {
    expect(calcularCenario("meta", { valorMeta: "", guardado: "", prazo: "", rendimento: "", aporte: "" }, ctx, hoje).erro).toBeTruthy()
  })
})

describe("aposentadoria", () => {
  const v = { idadeAtual: "30", idadeAlvo: "60", patrimonio: "0", aporte: "1000", rentabilidade: "0", renda: "4000", retirada: "4" }
  it("sem rentabilidade é só aporte x meses", () => {
    expect(r2(valorFuturo({ inicial: 0, aporte: 1000, meses: 360, anualPct: 0 }))).toBe(360000)
  })
  it("patrimônio necessário é renda anual dividida pela retirada", () => {
    const r = calcularCenario("aposentadoria", v, ctx, hoje)
    expect(r.linhas[0].valor.replace(/\s/g, " ").includes("1.200.000,00")).toBe(true)
    expect(r.linhas[1].rotulo).toBe("Falta estimada")
  })
  it("idade alvo menor que a atual dá erro", () => {
    expect(calcularCenario("aposentadoria", { ...v, idadeAlvo: "20" }, ctx, hoje).erro).toBeTruthy()
  })
  it("com aporte alto chega e mostra sobra", () => {
    const r = calcularCenario("aposentadoria", { ...v, aporte: "5000", rentabilidade: "4" }, ctx, hoje)
    expect(r.linhas[1].rotulo).toBe("Sobra estimada")
  })
})

describe("valoresIniciais", () => {
  it("usa as sugestões do app", () => {
    const m = valoresIniciais("meta", ctx)
    expect(m.rendimento).toBe("10")
    expect(m.guardado).toBe("0")
    const a = valoresIniciais("aposentadoria", ctx)
    expect(a.patrimonio).toBe("5000")
    expect(a.aporte).toBe("1000")
    expect(a.renda).toBe("3000")
  })
  it("sem dados, deixa vazio", () => {
    const a = valoresIniciais("aposentadoria", { rendimentoAnual: 0, patrimonio: 0, sobraMedia: 0, custoMensal: 0, rendaMedia: 0 })
    expect(a.aporte).toBe("")
    expect(a.renda).toBe("")
  })
})

describe("medias", () => {
  const d = (m) => new Date(2026, m - 1, 10, 12).toISOString()
  it("média dos 3 meses fechados, sem caixinha e sem o mês atual", () => {
    const tx = [
      { tipo: "entrada", valor: 3000, categoria: "salario", data: d(10) },
      { tipo: "saida", valor: 1000, categoria: "casa", data: d(10) },
      { tipo: "entrada", valor: 5000, categoria: "salario", data: d(9) },
      { tipo: "saida", valor: 2000, categoria: "casa", data: d(9) },
      { tipo: "saida", valor: 999, categoria: "caixinha", data: d(9) },
      { tipo: "entrada", valor: 9999, categoria: "salario", data: d(11) }
    ]
    const r = medias(tx, hoje)
    expect(r.meses).toBe(2)
    expect(r.rendaMedia).toBe(4000)
    expect(r.custoMensal).toBe(1500)
    expect(r.sobraMedia).toBe(2500)
  })
  it("sem histórico", () => {
    expect(medias([], hoje).meses).toBe(0)
  })
})

describe("duracao", () => {
  it("anos e meses", () => {
    expect(duracao(5)).toBe("5 meses")
    expect(duracao(12)).toBe("1 ano")
    expect(duracao(27)).toBe("2 anos e 3 meses")
    expect(duracao(13)).toBe("1 ano e 1 mês")
  })
})

describe("limparCenarios", () => {
  it("aceita só cenários bem formados e limpa os campos", () => {
    const r = limparCenarios([
      { id: "a", tipo: "meta", nome: "  Carro  ", criadoEm: 5, v: { valorMeta: "50000", prazo: 24, intruso: "x" } },
      { id: "a", tipo: "meta", nome: "dup", criadoEm: 6, v: {} },
      { id: "b", tipo: "invalido", nome: "x", criadoEm: 1, v: {} },
      { id: "c", tipo: "meta", nome: "sem v", criadoEm: 1 },
      null
    ])
    expect(r.length).toBe(1)
    expect(r[0].nome).toBe("Carro")
    expect(r[0].v.prazo).toBe("24")
    expect("intruso" in r[0].v).toBe(false)
    expect(limparCenarios(undefined)).toEqual([])
  })
  it("limita a 12", () => {
    const muitos = Array.from({ length: 20 }, (_, i) => ({ id: "x" + i, tipo: "meta", nome: "n", criadoEm: i, v: {} }))
    expect(limparCenarios(muitos).length).toBe(12)
  })
})
