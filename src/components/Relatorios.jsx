import { useMemo, useState } from "react"
import Icone from "./Icone"
import Vazio from "./Vazio"
import { nomeCategoria } from "../utils/categorias"
import { baixarTexto } from "../utils/exportar"
import { brl } from "../utils/formatar"
import { csvIR, resumoIR } from "../utils/ir"
import { dadosDoPeriodo } from "../utils/periodo"
import { imprimirRelatorio, montarRelatorioAnualHtml, montarRelatorioHtml, montarRelatorioIrHtml } from "../utils/relatorio"
import { anosDisponiveis, resumoDoAno } from "../utils/resumoAnual"

const MESES = ["Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho", "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"]

const nomeDe = (chave) => (chave === "sem-categoria" ? "Sem categoria" : nomeCategoria(chave))

// Relatórios em PDF (mês, ano) e resumo para imposto de renda.
function Relatorios({ transacoes, onAviso }) {

  const anos = useMemo(() => anosDisponiveis(transacoes), [transacoes])
  const [anoEscolhido, setAnoEscolhido] = useState(() => new Date().getFullYear())
  const [mes, setMes] = useState(() => new Date().getMonth() + 1) // 0 = ano inteiro

  const ano = anos.includes(anoEscolhido) ? anoEscolhido : anos[0]

  const periodo = useMemo(() => (ano ? dadosDoPeriodo(transacoes, ano, mes || null) : null), [transacoes, ano, mes])
  const ir = useMemo(() => (ano ? resumoIR(transacoes, ano) : null), [transacoes, ano])

  if (!ano) {
    return <Vazio icone="graficos">Quando você tiver transações, os relatórios aparecem aqui.</Vazio>
  }

  const tituloPeriodo = mes ? `${MESES[mes - 1]} de ${ano}` : `Ano de ${ano}`
  const agora = () => new Date().toLocaleString("pt-BR")

  function nomesDe(chaves) {
    return Object.fromEntries(chaves.map((c) => [c, nomeDe(c)]))
  }

  function pdfDetalhado() {
    const html = montarRelatorioHtml({
      titulo: tituloPeriodo,
      geradoEm: agora(),
      resumo: periodo.resumo,
      categorias: periodo.categorias.map((c) => ({ nome: nomeDe(c.categoria), valor: c.valor, porcentagem: c.porcentagem })),
      transacoes: periodo.transacoes.map((t) => ({
        data: t.data,
        descricao: t.descricao,
        categoriaNome: t.categoria ? nomeCategoria(t.categoria) : "",
        tipo: t.tipo,
        valor: t.valor
      }))
    })

    imprimirRelatorio(html)
    onAviso('Na janela que abrir, escolha "Salvar como PDF"')
  }

  function pdfAnual() {
    const resumo = resumoDoAno(transacoes, ano)

    imprimirRelatorio(montarRelatorioAnualHtml({
      ano,
      geradoEm: agora(),
      resumo,
      categoriasNomes: nomesDe(resumo.topCategorias.map((c) => c.categoria))
    }))

    onAviso('Na janela que abrir, escolha "Salvar como PDF"')
  }

  function pdfIr() {
    imprimirRelatorio(montarRelatorioIrHtml({
      ano,
      geradoEm: agora(),
      resumo: ir,
      categoriasNomes: nomesDe(ir.rendimentos.porCategoria.map((c) => c.categoria))
    }))

    onAviso('Na janela que abrir, escolha "Salvar como PDF"')
  }

  function csvDoIr() {
    baixarTexto(csvIR(ir), `imposto-de-renda-${ano}.csv`)
    onAviso("Arquivo do imposto de renda baixado")
  }

  const r = periodo.resumo
  const semDados = periodo.transacoes.length === 0

  return (
    <div className="rel">

      <section className="rel-bloco" aria-labelledby="rel-titulo">
        <div className="rel-topo">
          <h3 id="rel-titulo">Relatórios</h3>

          <div className="rel-filtros">
            <select value={ano} onChange={(e) => setAnoEscolhido(Number(e.target.value))} aria-label="Ano do relatório">
              {anos.map((a) => <option key={a} value={a}>{a}</option>)}
            </select>

            <select value={mes} onChange={(e) => setMes(Number(e.target.value))} aria-label="Mês do relatório">
              <option value={0}>Ano inteiro</option>
              {MESES.map((m, i) => <option key={m} value={i + 1}>{m}</option>)}
            </select>
          </div>
        </div>

        <p className="rel-sub">{tituloPeriodo}</p>

        <div className="rel-cartoes">
          <div><small>Entradas</small><strong className="valor-privado entrada">{brl(r.entradas)}</strong></div>
          <div><small>Saídas</small><strong className="valor-privado saida">{brl(r.saidas)}</strong></div>
          <div><small>Saldo</small><strong className="valor-privado">{brl(r.saldo)}</strong></div>
          <div>
            <small>Taxa de poupança</small>
            <strong>{r.taxaPoupanca === null ? "-" : `${r.taxaPoupanca.toFixed(1)}%`}</strong>
          </div>
        </div>

        {semDados && <p className="rel-vazio">Sem lançamentos neste período.</p>}

        <div className="rel-acoes">
          <button className="btn-exportar" onClick={pdfDetalhado} disabled={semDados}>
            <Icone nome="baixar" tamanho={16} />
            PDF detalhado ({tituloPeriodo})
          </button>

          <button className="btn-exportar" onClick={pdfAnual}>
            <Icone nome="baixar" tamanho={16} />
            PDF resumo de {ano}
          </button>
        </div>
      </section>

      <section className="rel-bloco" aria-labelledby="ir-titulo">
        <div className="rel-topo">
          <h3 id="ir-titulo">Imposto de renda {ano}</h3>
        </div>

        <p className="rel-sub">
          Despesas que você marcou como dedutíveis ao lançar (campo "Imposto de renda"
          no formulário).
        </p>

        {ir.grupos.length === 0 ? (
          <p className="rel-vazio">Nenhum lançamento marcado em {ano}. Ao lançar ou editar uma saída, escolha o tipo em "Imposto de renda".</p>
        ) : (
          <>
            <ul className="rel-lista">
              {ir.grupos.map((g) => (
                <li key={g.id}>
                  <span>{g.nome} <small>({g.itens.length})</small></span>
                  <strong className="valor-privado">{brl(g.total)}</strong>
                </li>
              ))}
              <li className="rel-total">
                <span>Total marcado</span>
                <strong className="valor-privado">{brl(ir.totalDedutivel)}</strong>
              </li>
            </ul>

            <div className="rel-acoes">
              <button className="btn-exportar" onClick={pdfIr}>
                <Icone nome="baixar" tamanho={16} />
                PDF do imposto de renda
              </button>

              <button className="btn-exportar" onClick={csvDoIr}>
                <Icone nome="baixar" tamanho={16} />
                Baixar planilha (CSV)
              </button>
            </div>
          </>
        )}

        <p className="rel-aviso">
          Este resumo só organiza seus lançamentos: ele não calcula imposto nem
          substitui um contador. Limites e regras de dedução mudam todo ano, confira na Receita Federal.
        </p>
      </section>

    </div>
  )
}

export default Relatorios
