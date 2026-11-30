import { useMemo, useState } from "react"
import { novoId } from "../utils/formatar"
import {
  CAMPOS, MAX_CENARIOS, TIPOS_PLANO, calcularCenario, medias, valoresIniciais
} from "../utils/planejador"

const ROTULO_PRINCIPAL = {
  meta: "Guardar por mês",
  financiamento: "Parcela fixa",
  aposentadoria: "Patrimônio na idade alvo"
}

// Planejador de vida: meta com prazo, financiamento e aposentadoria.
function Planejador({ transacoes, caixinhas, cdi, pctCdi, cenarios, onSalvar, onExcluir, onAviso }) {

  const ctx = useMemo(() => {
    const m = medias(transacoes)

    return {
      rendimentoAnual: (Number(cdi) * Number(pctCdi)) / 100 || 0,
      patrimonio: caixinhas.reduce((s, c) => s + (Number(c.saldo) || 0), 0),
      ...m
    }
  }, [transacoes, caixinhas, cdi, pctCdi])

  const [tipo, setTipo] = useState("meta")
  const [valores, setValores] = useState(() => ({
    meta: valoresIniciais("meta", ctx),
    financiamento: valoresIniciais("financiamento", ctx),
    aposentadoria: valoresIniciais("aposentadoria", ctx)
  }))
  const [nome, setNome] = useState("")
  const [marcados, setMarcados] = useState([])

  const campos = CAMPOS[tipo]
  const atual = useMemo(() => calcularCenario(tipo, valores[tipo], ctx), [tipo, valores, ctx])
  const salvos = cenarios.filter((c) => c.tipo === tipo)
  const idsMarcados = marcados.filter((id) => salvos.some((c) => c.id === id))

  function mudar(campo, valor) {
    setValores((v) => ({ ...v, [tipo]: { ...v[tipo], [campo]: valor } }))
  }

  function salvar(evento) {
    evento.preventDefault()

    if (atual.erro) return onAviso(atual.erro, "erro")
    if (nome.trim() === "") return onAviso("Dê um nome para o cenário", "erro")
    if (cenarios.length >= MAX_CENARIOS) return onAviso(`Você pode guardar até ${MAX_CENARIOS} cenários. Exclua um para salvar outro`, "erro")

    onSalvar({ id: novoId(), tipo, nome: nome.trim().slice(0, 40), v: { ...valores[tipo] }, criadoEm: Date.now() })
    setNome("")
    onAviso("Cenário salvo")
  }

  function carregar(c) {
    setValores((v) => ({ ...v, [tipo]: { ...valoresIniciais(tipo, ctx), ...c.v } }))
    onAviso(`"${c.nome}" carregado`)
  }

  function alternar(id) {
    setMarcados((m) => (m.includes(id) ? m.filter((x) => x !== id) : [...m, id]))
  }

  // Comparação: o cenário em edição ao lado dos marcados
  const colunas = idsMarcados.length > 0
    ? [{ id: "atual", nome: "Em edição", r: atual }, ...salvos.filter((c) => idsMarcados.includes(c.id)).map((c) => ({ id: c.id, nome: c.nome, r: calcularCenario(tipo, c.v, ctx) }))]
    : []

  const rotulosComparacao = []

  for (const col of colunas) {
    for (const l of col.r.linhas || []) {
      if (!rotulosComparacao.includes(l.rotulo)) rotulosComparacao.push(l.rotulo)
    }
  }

  return (
    <div className="plan">

      <section className="rel-bloco" aria-labelledby="plan-titulo">
        <div className="rel-topo">
          <h3 id="plan-titulo">Planejador de vida</h3>
        </div>

        <p className="rel-sub">
          Simule metas, financiamentos e a aposentadoria com os seus números. Os campos já
          vêm preenchidos com o que o app sabe de você (rendimento das caixinhas, média dos
          últimos meses). Mude o que quiser.
        </p>

        <div className="plan-abas" role="tablist" aria-label="Tipo de simulação">
          {TIPOS_PLANO.map((t) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={tipo === t.id}
              className={tipo === t.id ? "plan-aba ativa" : "plan-aba"}
              onClick={() => setTipo(t.id)}
            >
              {t.nome}
            </button>
          ))}
        </div>

        <div className="plan-campos">
          {campos.map((c) => (
            <div key={c.id} className="plan-campo">
              <label htmlFor={`plan-${tipo}-${c.id}`}>{c.rotulo}</label>

              <div className="plan-entrada">
                <input
                  id={`plan-${tipo}-${c.id}`}
                  type="text"
                  inputMode="decimal"
                  autoComplete="off"
                  value={valores[tipo][c.id] ?? ""}
                  onChange={(e) => mudar(c.id, e.target.value)}
                />
                <span>{c.sufixo}</span>
              </div>

              {c.ajuda && <small>{c.ajuda}</small>}
            </div>
          ))}
        </div>
      </section>

      <section className="rel-bloco plan-resultado" aria-live="polite" aria-labelledby="plan-res-titulo">
        <h3 id="plan-res-titulo" className="sr-only">Resultado da simulação</h3>

        {atual.erro ? (
          <p className="rel-vazio">{atual.erro}</p>
        ) : (
          <>
            <div className="plan-destaque">
              <small>{atual.destaque.rotulo}</small>
              <strong className="valor-privado">{atual.destaque.valor}</strong>
            </div>

            <ul className="rel-lista">
              {atual.linhas.map((l) => (
                <li key={l.rotulo}>
                  <span>{l.rotulo}</span>
                  <strong className="valor-privado">{l.valor}</strong>
                </li>
              ))}
            </ul>

            {atual.tabela && (
              <div className="plan-tabela-caixa">
                <table className="plan-tabela">
                  <thead>
                    <tr>{atual.tabela.colunas.map((c) => <th key={c}>{c}</th>)}</tr>
                  </thead>
                  <tbody>
                    {atual.tabela.linhas.map((linha) => (
                      <tr key={linha[0]}>{linha.map((cel, i) => <td key={i}>{cel}</td>)}</tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {atual.notas.map((n) => <p key={n} className="rel-aviso">{n}</p>)}

            <form className="plan-salvar" onSubmit={salvar}>
              <input
                type="text"
                maxLength={40}
                placeholder="Nome do cenário (ex.: Carro em 3 anos)"
                aria-label="Nome do cenário"
                value={nome}
                onChange={(e) => setNome(e.target.value)}
              />
              <button type="submit" className="btn-exportar">Salvar cenário</button>
            </form>
          </>
        )}
      </section>

      <section className="rel-bloco" aria-labelledby="plan-salvos-titulo">
        <h3 id="plan-salvos-titulo" className="plan-subtitulo">Cenários salvos</h3>

        {salvos.length === 0 ? (
          <p className="rel-vazio">Nenhum cenário de {TIPOS_PLANO.find((t) => t.id === tipo).nome.toLowerCase()} ainda. Salve um para comparar com outro depois.</p>
        ) : (
          <ul className="rel-lista">
            {salvos.map((c) => {
              const r = calcularCenario(tipo, c.v, ctx)

              return (
                <li key={c.id} className="plan-salvo">
                  <label className="plan-marcar">
                    <input type="checkbox" checked={idsMarcados.includes(c.id)} onChange={() => alternar(c.id)} />
                    <span>
                      <strong>{c.nome}</strong>
                      <small className="valor-privado">{r.erro ? "Dados incompletos" : `${r.destaque.rotulo}: ${r.destaque.valor}`}</small>
                    </span>
                  </label>

                  <div className="aparelho-acoes">
                    <button type="button" className="btn-exportar" onClick={() => carregar(c)}>Carregar</button>
                    <button type="button" className="btn-exportar" onClick={() => onExcluir(c.id)} aria-label={`Excluir o cenário ${c.nome}`}>Excluir</button>
                  </div>
                </li>
              )
            })}
          </ul>
        )}

        {salvos.length > 0 && idsMarcados.length === 0 && (
          <p className="rel-aviso">Marque um ou mais cenários para compará-los com o que está na tela.</p>
        )}
      </section>

      {colunas.length > 0 && (
        <section className="rel-bloco" aria-labelledby="plan-comp-titulo">
          <h3 id="plan-comp-titulo" className="plan-subtitulo">Comparação</h3>

          <div className="plan-tabela-caixa">
            <table className="plan-tabela plan-comparacao">
              <thead>
                <tr>
                  <th />
                  {colunas.map((c) => <th key={c.id}>{c.nome}</th>)}
                </tr>
              </thead>
              <tbody>
                <tr>
                  <th scope="row">{ROTULO_PRINCIPAL[tipo]}</th>
                  {colunas.map((c) => <td key={c.id}>{c.r.erro ? "-" : c.r.destaque.valor}</td>)}
                </tr>

                {rotulosComparacao.map((rot) => (
                  <tr key={rot}>
                    <th scope="row">{rot}</th>
                    {colunas.map((c) => <td key={c.id}>{c.r.linhas?.find((l) => l.rotulo === rot)?.valor ?? "-"}</td>)}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

    </div>
  )
}

export default Planejador
