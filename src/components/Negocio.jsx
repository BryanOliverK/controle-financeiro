import { useMemo, useState } from "react"
import Vazio from "./Vazio"
import { brl } from "../utils/formatar"
import {
  doNegocio,
  faturamentoDoAno,
  limparNegocio,
  lucroPorMes,
  proximoDas,
  rankingClientes,
  statusMei,
  totaisDoAno
} from "../utils/negocio"

const MESES = ["Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez"]

const ROTULO_SITUACAO = {
  ok: "Dentro do limite",
  atencao: "Perto do limite",
  estourou: "Acima do limite"
}

// Painel do modo empreendedor: limite do MEI, DAS, clientes e lucro real.
function Negocio({ transacoes, negocio, onSalvar }) {
  const hoje = new Date()
  const anoAtual = hoje.getFullYear()

  const anos = useMemo(() => {
    const set = new Set([anoAtual])

    for (const t of doNegocio(transacoes)) {
      const a = new Date(t.data).getFullYear()

      if (Number.isFinite(a)) set.add(a)
    }

    return [...set].sort((a, b) => b - a)
  }, [transacoes, anoAtual])

  const [ano, setAno] = useState(anoAtual)
  const [mesCliente, setMesCliente] = useState(0) // 0 = ano inteiro

  const [limite, setLimite] = useState(String(negocio.limiteMei))
  const [dasValor, setDasValor] = useState(negocio.dasValor ? String(negocio.dasValor) : "")
  const [dasDia, setDasDia] = useState(String(negocio.dasDia))

  const faturado = useMemo(() => faturamentoDoAno(transacoes, ano), [transacoes, ano])
  const st = statusMei(faturado, negocio.limiteMei)
  const linhas = useMemo(() => lucroPorMes(transacoes, ano), [transacoes, ano])
  const totais = totaisDoAno(linhas)
  const clientes = useMemo(() => rankingClientes(transacoes, ano, mesCliente || null), [transacoes, ano, mesCliente])
  const totalClientes = clientes.reduce((s, c) => s + c.total, 0)
  const das = proximoDas(negocio.dasDia, hoje)

  function salvar(e) {
    e.preventDefault()

    onSalvar(limparNegocio({ ...negocio, limiteMei: limite, dasValor, dasDia }))
  }

  const pct = Math.min(100, Math.round(st.pct * 100))
  const temDados = doNegocio(transacoes).length > 0

  return (
    <div className="neg">

      <section className="rel-bloco" aria-labelledby="neg-mei">
        <div className="rel-topo">
          <h3 id="neg-mei">Limite do MEI</h3>

          <select
            className="neg-ano"
            aria-label="Ano"
            value={ano}
            onChange={(e) => setAno(Number(e.target.value))}
          >
            {anos.map((a) => <option key={a} value={a}>{a}</option>)}
          </select>
        </div>

        <div className="neg-destaque">
          <strong>{brl(faturado)}</strong>
          <span>de {brl(negocio.limiteMei)} faturados em {ano}</span>
        </div>

        <div
          className={`neg-barra neg-${st.situacao}`}
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={pct}
          aria-label="Faturamento do ano em relação ao limite do MEI"
        >
          <span style={{ width: `${pct}%` }} />
        </div>

        <p className={`neg-situacao neg-${st.situacao}`}>
          {ROTULO_SITUACAO[st.situacao]} · {Math.round(st.pct * 100)}%
          {st.situacao === "estourou"
            ? ` · ${brl(st.excedente)} acima`
            : ` · restam ${brl(st.restante)}`}
        </p>

        <p className="rel-sub">
          O limite é editável porque as regras podem mudar: confira o valor atual no Portal do Empreendedor.
        </p>
      </section>

      <section className="rel-bloco" aria-labelledby="neg-cfg">
        <div className="rel-topo">
          <h3 id="neg-cfg">Configurações e DAS</h3>
        </div>

        <p className="rel-sub">
          Próximo DAS: dia {String(das.data.getDate()).padStart(2, "0")}/{String(das.data.getMonth() + 1).padStart(2, "0")}
          {das.dias === 0 ? " (hoje)" : ` (em ${das.dias} ${das.dias === 1 ? "dia" : "dias"})`}.
          O app avisa nos 5 dias antes.
        </p>

        <form className="neg-form" onSubmit={salvar}>
          <div className="plan-campo">
            <label htmlFor="neg-limite">Limite anual (R$)</label>
            <div className="plan-entrada">
              <input id="neg-limite" type="number" inputMode="decimal" min="0" step="0.01" value={limite} onChange={(e) => setLimite(e.target.value)} />
            </div>
          </div>

          <div className="plan-campo">
            <label htmlFor="neg-das">Valor do DAS (R$)</label>
            <div className="plan-entrada">
              <input id="neg-das" type="number" inputMode="decimal" min="0" step="0.01" placeholder="0,00" value={dasValor} onChange={(e) => setDasValor(e.target.value)} />
            </div>
          </div>

          <div className="plan-campo">
            <label htmlFor="neg-dia">Dia do vencimento</label>
            <div className="plan-entrada">
              <input id="neg-dia" type="number" inputMode="numeric" min="1" max="31" step="1" value={dasDia} onChange={(e) => setDasDia(e.target.value)} />
            </div>
          </div>

          <button type="submit" className="neg-salvar">Salvar</button>
        </form>
      </section>

      <section className="rel-bloco" aria-labelledby="neg-lucro">
        <div className="rel-topo">
          <h3 id="neg-lucro">Lucro real por mês</h3>
        </div>

        <p className="rel-sub">Receita (entradas) menos custos (saídas) do negócio, em {ano}.</p>

        {!temDados ? (
          <Vazio icone="graficos">Troque para "Meu negócio" e lance vendas e custos para ver o lucro aqui.</Vazio>
        ) : (
          <div className="neg-tabela" role="table" aria-label="Lucro por mês">
            <div className="neg-linha neg-cab" role="row">
              <span role="columnheader">Mês</span>
              <span role="columnheader">Receita</span>
              <span role="columnheader">Custos</span>
              <span role="columnheader">Lucro</span>
            </div>

            {linhas.map((l) => (
              <div className="neg-linha" role="row" key={l.chave}>
                <span role="cell">{MESES[l.mes - 1]}</span>
                <span role="cell">{brl(l.receita)}</span>
                <span role="cell">{brl(l.custos)}</span>
                <span role="cell" className={l.lucro < 0 ? "neg-neg" : "neg-pos"}>{brl(l.lucro)}</span>
              </div>
            ))}

            <div className="neg-linha neg-total" role="row">
              <span role="cell">Ano</span>
              <span role="cell">{brl(totais.receita)}</span>
              <span role="cell">{brl(totais.custos)}</span>
              <span role="cell" className={totais.lucro < 0 ? "neg-neg" : "neg-pos"}>{brl(totais.lucro)}</span>
            </div>
          </div>
        )}
      </section>

      <section className="rel-bloco" aria-labelledby="neg-cli">
        <div className="rel-topo">
          <h3 id="neg-cli">Receita por cliente</h3>

          <select
            className="neg-ano"
            aria-label="Período dos clientes"
            value={mesCliente}
            onChange={(e) => setMesCliente(Number(e.target.value))}
          >
            <option value={0}>Ano inteiro</option>
            {MESES.map((m, i) => <option key={m} value={i + 1}>{m}</option>)}
          </select>
        </div>

        {clientes.length === 0 ? (
          <p className="rel-sub">Nenhuma entrada neste período. Informe o cliente ao lançar uma entrada.</p>
        ) : (
          <ul className="neg-clientes">
            {clientes.map((c) => (
              <li key={c.cliente}>
                <div className="neg-cli-topo">
                  <span className={c.semCliente ? "neg-cli-nome neg-sem" : "neg-cli-nome"}>{c.cliente}</span>
                  <strong>{brl(c.total)}</strong>
                </div>

                <div className="neg-cli-barra" aria-hidden="true">
                  <span style={{ width: `${totalClientes > 0 ? Math.round((c.total / totalClientes) * 100) : 0}%` }} />
                </div>

                <small>{c.qtd} {c.qtd === 1 ? "recebimento" : "recebimentos"}</small>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}

export default Negocio
