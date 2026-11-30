import { describe, it, expect } from "vitest"
import { adicionarEntradas, descrever, diferencas, limparHistorico, podeReverter, reverter } from "./atividade"

let n = 0
const id = () => "e" + ++n
const t1 = { id: "1", descricao: "Mercado", valor: 50, tipo: "saida", categoria: "alimentacao", data: "2026-11-01T12:00:00.000Z" }
const t2 = { id: "2", descricao: "Salário", valor: 3000, tipo: "entrada", categoria: "salario", data: "2026-11-05T12:00:00.000Z" }

describe("diferencas", () => {
  it("não registra nada quando nada mudou", () => {
    expect(diferencas([t1], [t1], 1, id)).toEqual([])
    expect(diferencas([t1], [{ ...t1 }], 1, id)).toEqual([])
  })

  it("registra criação", () => {
    const r = diferencas([t1], [t1, t2], 10, id)
    expect(r.length).toBe(1)
    expect(r[0].a).toBe("criou")
    expect(r[0].tid).toBe("2")
    expect(r[0].v).toBe(3000)
    expect(r[0].t).toBe(10)
  })

  it("registra edição com antes e depois", () => {
    const r = diferencas([t1], [{ ...t1, valor: 60, descricao: "Feira" }], 10, id)
    expect(r.length).toBe(1)
    expect(r[0].a).toBe("editou")
    expect(r[0].mud).toEqual([["descricao", "Mercado", "Feira"], ["valor", 50, 60]])
  })

  it("registra exclusão com cópia", () => {
    const r = diferencas([t1, t2], [t2], 10, id)
    expect(r[0].a).toBe("excluiu")
    expect(r[0].snap).toEqual(t1)
  })

  it("etiquetas e ocultar contam como edição", () => {
    const r = diferencas([t1], [{ ...t1, oculta: true, etiquetas: ["viagem"] }], 10, id)
    expect(r[0].mud).toEqual([["oculta", false, true], ["etiquetas", "", "viagem"]])
  })

  it("muitas mudanças viram uma linha só", () => {
    const muitas = Array.from({ length: 10 }, (_, i) => ({ ...t1, id: "n" + i }))
    const r = diferencas([], muitas, 10, id)
    expect(r.length).toBe(1)
    expect(r[0].a).toBe("varios")
    expect(r[0].c).toBe(10)
    expect(descrever(r[0]).detalhe).toBe("10 criados")
  })
})

describe("adicionarEntradas", () => {
  const dia = 24 * 3600 * 1000
  it("põe as novas na frente", () => {
    const r = adicionarEntradas([{ id: "a", t: 100 }], [{ id: "b", t: 200 }], 300)
    expect(r.map((e) => e.id)).toEqual(["b", "a"])
  })
  it("descarta as de mais de 60 dias", () => {
    const agora = 100 * dia
    const r = adicionarEntradas([{ id: "velha", t: 10 * dia }, { id: "ok", t: 90 * dia }], [], agora)
    expect(r.map((e) => e.id)).toEqual(["ok"])
  })
  it("limita a 120 entradas", () => {
    const muitas = Array.from({ length: 150 }, (_, i) => ({ id: "x" + i, t: 1000 }))
    expect(adicionarEntradas(muitas, [], 1000).length).toBe(120)
  })
})

describe("limparHistorico", () => {
  it("aceita só entradas bem formadas, sem repetir, da mais nova para a mais antiga", () => {
    const r = limparHistorico([
      { id: "a", t: 1, a: "criou" },
      { id: "b", t: 5, a: "excluiu" },
      { id: "b", t: 6, a: "excluiu" },
      { id: "c", t: "x", a: "criou" },
      { id: "d", t: 2, a: "outra" },
      null,
      "texto"
    ])
    expect(r.map((e) => e.id)).toEqual(["b", "a"])
    expect(limparHistorico(undefined)).toEqual([])
  })
})

describe("reverter", () => {
  it("traz de volta o excluído", () => {
    const e = diferencas([t1, t2], [t2], 10, id)[0]
    expect(podeReverter(e, [t2])).toBe(true)
    expect(reverter([t2], e)).toEqual([t2, t1])
  })
  it("não duplica se já voltou", () => {
    const e = diferencas([t1, t2], [t2], 10, id)[0]
    expect(podeReverter(e, [t1, t2])).toBe(false)
    expect(reverter([t1, t2], e)).toEqual([t1, t2])
  })
  it("desfaz a edição", () => {
    const editada = { ...t1, valor: 60, descricao: "Feira" }
    const e = diferencas([t1], [editada], 10, id)[0]
    expect(podeReverter(e, [editada])).toBe(true)
    expect(reverter([editada, t2], e)).toEqual([t1, t2])
  })
  it("desfaz ocultar e etiquetas", () => {
    const editada = { ...t1, oculta: true, etiquetas: ["a", "b"] }
    const e = diferencas([t1], [editada], 10, id)[0]
    expect(reverter([editada], e)).toEqual([t1])
  })
  it("não desfaz edição já alterada de novo", () => {
    const editada = { ...t1, valor: 60 }
    const e = diferencas([t1], [editada], 10, id)[0]
    expect(podeReverter(e, [{ ...t1, valor: 70 }])).toBe(false)
  })
  it("criação não tem desfazer", () => {
    const e = diferencas([], [t1], 10, id)[0]
    expect(podeReverter(e, [t1])).toBe(false)
  })
  it("transação que sumiu não quebra a edição", () => {
    const e = diferencas([t1], [{ ...t1, valor: 60 }], 10, id)[0]
    expect(podeReverter(e, [])).toBe(false)
  })
})

describe("descrever", () => {
  it("mostra a edição com antes e depois", () => {
    const e = diferencas([t1], [{ ...t1, valor: 60 }], 10, id)[0]
    const d = descrever(e)
    expect(d.titulo).toBe('Editou "Mercado"')
    expect(d.detalhe.includes("valor:")).toBe(true)
    expect(d.detalhe.includes("→")).toBe(true)
  })
  it("mostra exclusão", () => {
    expect(descrever(diferencas([t1], [], 10, id)[0]).titulo).toBe('Excluiu "Mercado"')
  })
})
