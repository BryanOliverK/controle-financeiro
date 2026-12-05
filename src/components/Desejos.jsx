import { useEffect, useMemo, useRef, useState } from "react"
import Icone from "./Icone"
import Vazio from "./Vazio"
import ConfirmarAcao from "./ConfirmarAcao"
import { brl, contar, hojeLocal, novoId } from "../utils/formatar"
import { categoriasPara, infoCategoria } from "../utils/categorias"
import { fotoDeProduto } from "../utils/fotoProduto"
import { arquivoDeDataUrl, buscarPreview } from "../utils/previewLink"
import {
  LIMITE_NOME_DESEJO, LIMITE_NOTA_DESEJO, MAX_DESEJOS,
  atualizarPreco, criarDesejo, diasDeEspera, esperaAcabou, esperarMais, lojaDoLink, marcarDesistido,
  limparLink, menorPreco, perfilDoDesejo, podeAdicionar, retomar, simularCompra, totaisDesejos, validarDesejo, variacaoPreco
} from "../utils/desejos"

const ABAS = [
  { id: "quero", nome: "Quero" },
  { id: "comprei", nome: "Comprei" },
  { id: "desisti", nome: "Desisti" }
]

const VEREDITOS = {
  cabe: { classe: "ok", titulo: "Cabe no seu mês", texto: "Seu saldo e suas metas aguentam essa compra." },
  aperta: { classe: "alerta", titulo: "Vai apertar", texto: "Dá para comprar, mas o fim do mês fica no limite." },
  estoura: { classe: "estouro", titulo: "Não cabe agora", texto: "Essa compra deixa o saldo negativo ou passa de uma meta." }
}

const statusTexto = (s) => (s ? `${Math.round(s.porcentagem)}% ${s.nivel === "estourado" ? "(estourada)" : ""}`.trim() : "")

function agora() {
  return new Date()
}

function dataCurta(iso) {
  const d = new Date(iso)
  return Number.isNaN(d.getTime()) ? "" : d.toLocaleDateString("pt-BR", { day: "2-digit", month: "short", year: "numeric" })
}

function Desejos({ lista, perfil, onMudar, contexto, contas = [], cartoes = [], onComprar, onDesfazerCompra, onGuardar, onAviso }) {
  const [aba, setAba] = useState("quero")
  const [formAberto, setFormAberto] = useState(false)
  const [editandoId, setEditandoId] = useState("")
  const [selecionados, setSelecionados] = useState(() => new Set())
  const [comprando, setComprando] = useState(null)
  const [apagando, setApagando] = useState(null)
  const [desfazendo, setDesfazendo] = useState(null)
  const [atualizando, setAtualizando] = useState("")
  const refSimulador = useRef(null)

  const doPerfil = useMemo(() => lista.filter((d) => perfilDoDesejo(d) === perfil), [lista, perfil])
  const mostrados = useMemo(
    () => doPerfil.filter((d) => d.estado === aba).sort((a, b) => (b.resolvidoEm || b.criadoEm).localeCompare(a.resolvidoEm || a.criadoEm)),
    [doPerfil, aba]
  )
  const totais = useMemo(() => totaisDesejos(doPerfil), [doPerfil])
  const contagem = (id) => doPerfil.filter((d) => d.estado === id).length

  // Só fica selecionado o que ainda é "quero" deste perfil
  const escolhidos = useMemo(
    () => doPerfil.filter((d) => d.estado === "quero" && selecionados.has(d.id)),
    [doPerfil, selecionados]
  )

  const simulacao = useMemo(() => {
    if (escolhidos.length === 0) return null

    return simularCompra({
      itens: escolhidos.map((d) => ({ valor: d.preco, categoria: d.categoria })),
      saldoHoje: contexto.saldoHoje,
      saldoPrevisto: contexto.saldoPrevisto,
      gastoMes: contexto.gastoMes,
      metaGasto: contexto.metaGasto,
      orcamentos: contexto.orcamentos,
      gastoCategoria: contexto.gastoCategoria
    })
  }, [escolhidos, contexto])

  function alternar(id) {
    setSelecionados((atual) => {
      const novo = new Set(atual)
      if (novo.has(id)) novo.delete(id)
      else novo.add(id)
      return novo
    })
  }

  function simularUm(id) {
    setSelecionados(new Set([id]))
    setTimeout(() => refSimulador.current?.scrollIntoView?.({ behavior: "smooth", block: "center" }), 50)
  }

  function trocar(id, novo) {
    onMudar(lista.map((d) => (d.id === id ? novo : d)))
  }

  async function atualizarPrecoDoItem(d) {
    if (!d.link || atualizando) return

    setAtualizando(d.id)

    const r = await buscarPreview(d.link)

    setAtualizando("")

    if (!r.ok || !r.preco) {
      onAviso(r.ok ? "Não achei o preço nessa página. Edite o item para mudar à mão." : r.erro)
      return
    }

    const novo = atualizarPreco(d, r.preco, agora())

    onMudar(lista.map((x) => (x.id === d.id ? novo : x)))

    const v = variacaoPreco(novo)
    onAviso(r.preco === d.preco ? "O preço continua o mesmo" : r.preco < d.preco ? `Caiu para ${brl(r.preco)}${v ? ` (${v.pct}% desde o início)` : ""}` : `Subiu para ${brl(r.preco)}`)
  }

  function apagar(d) {
    onMudar(lista.filter((x) => x.id !== d.id))
    setSelecionados((atual) => { const n = new Set(atual); n.delete(d.id); return n })
    setApagando(null)
    onAviso("Item apagado")
  }

  const itemEditando = lista.find((d) => d.id === editandoId) || null

  return (
    <div className="dsj">
      <div className="dsj-abas" role="tablist">
        {ABAS.map((a) => (
          <button
            key={a.id}
            type="button"
            role="tab"
            aria-selected={aba === a.id}
            className={aba === a.id ? "ativo" : ""}
            onClick={() => setAba(a.id)}
          >
            {a.nome} <span>{contagem(a.id)}</span>
          </button>
        ))}
      </div>

      <div className="dsj-totais">
        {aba === "comprei" ? (
          <div className="dsj-total">
            <span>Já comprei</span>
            <strong className="valor-privado">{brl(totais.comprado)}</strong>
          </div>
        ) : (
          <div className="dsj-total">
            <span>Falta comprar</span>
            <strong className="valor-privado">{brl(totais.quero)}</strong>
          </div>
        )}
        <div className="dsj-total dsj-evitado">
          <span>Dinheiro que não saiu</span>
          <strong className="valor-privado">{brl(totais.evitado)}</strong>
        </div>
      </div>

      <div className="dsj-novo">
        <button
          type="button"
          className="btn-contorno"
          onClick={() => { setEditandoId(""); setFormAberto(true) }}
          disabled={!podeAdicionar(lista, perfil)}
        >
          + Adicionar item
        </button>
      </div>

      {!podeAdicionar(lista, perfil) && (
        <p className="dsj-aviso">Você chegou ao limite de {MAX_DESEJOS} itens em "Quero". Compre, desista ou apague algum para adicionar outro.</p>
      )}

      {formAberto && (
        <FormularioDesejo
          key={editandoId || "novo"}
          item={itemEditando}
          perfil={perfil}
          onCancelar={() => { setFormAberto(false); setEditandoId("") }}
          onSalvar={(dados) => {
            if (itemEditando) {
              const editado = { ...itemEditando, ...dados }
              const novoPreco = Number(String(dados.preco).replace(",", "."))
              trocar(itemEditando.id, novoPreco > 0 && novoPreco !== itemEditando.preco ? atualizarPreco(editado, novoPreco, agora()) : editado)
              onAviso("Item atualizado")
            } else {
              onMudar([...lista, criarDesejo({ ...dados, perfil }, novoId(), agora())])
              onAviso(dados.esperar ? "Item guardado. Pergunto de novo em 7 dias" : "Item guardado")
              setAba("quero")
            }
            setFormAberto(false)
            setEditandoId("")
          }}
        />
      )}

      {simulacao && (
        <section className="dsj-simulador" aria-labelledby="dsj-sim" ref={refSimulador}>
          <span className={`dsj-carimbo dsj-${VEREDITOS[simulacao.veredito].classe}`} role="status">{VEREDITOS[simulacao.veredito].titulo}</span>

          <h3 id="dsj-sim">E se eu comprar?</h3>

          <p className="dsj-sim-itens">
            {escolhidos.length === 1 ? escolhidos[0].nome : contar(escolhidos.length, "item", "itens")}
            <br />
            <span className="valor-privado">{brl(simulacao.total)}</span>
          </p>

          <dl className="dsj-linhas">
            <div>
              <dt>Saldo hoje</dt>
              <dd className="valor-privado">{brl(contexto.saldoHoje)} <i aria-hidden="true">→</i> <b className={simulacao.saldoDepois < 0 ? "neg" : ""}>{brl(simulacao.saldoDepois)}</b></dd>
            </div>

            {simulacao.previstoDepois !== null && (
              <div>
                <dt>Previsão do mês</dt>
                <dd className="valor-privado">{brl(contexto.saldoPrevisto)} <i aria-hidden="true">→</i> <b className={simulacao.previstoDepois < 0 ? "neg" : ""}>{brl(simulacao.previstoDepois)}</b></dd>
              </div>
            )}

            {simulacao.meta && (
              <div>
                <dt>Meta de gastos</dt>
                <dd>{statusTexto(simulacao.meta.antes)} <i aria-hidden="true">→</i> <b className={simulacao.meta.depois.nivel === "estourado" ? "neg" : ""}>{statusTexto(simulacao.meta.depois)}</b></dd>
              </div>
            )}

            {simulacao.orcamentosAfetados.map((o) => (
              <div key={o.categoria}>
                <dt>Orçamento de {infoCategoria(o.categoria)?.nome || "categoria"}</dt>
                <dd>{statusTexto(o.antes)} <i aria-hidden="true">→</i> <b className={o.depois.nivel === "estourado" ? "neg" : ""}>{statusTexto(o.depois)}</b></dd>
              </div>
            ))}
          </dl>

          <p className="dsj-sim-rodape">
            {VEREDITOS[simulacao.veredito].texto} Simulação: nada é lançado até você confirmar a compra.
            {" "}<button type="button" className="grp-link" onClick={() => setSelecionados(new Set())}>Limpar seleção</button>
          </p>
        </section>
      )}

      <section className="dsj-lista-bloco" aria-label="Lista">

        {mostrados.length === 0 ? (
          <Vazio
            icone="carrinho"
            titulo={aba === "quero" ? "Nada na lista ainda" : aba === "comprei" ? "Nenhuma compra registrada" : "Nenhuma desistência"}
            acao={aba === "quero" && podeAdicionar(lista, perfil) ? { texto: "Adicionar o primeiro item", onClick: () => setFormAberto(true), icone: "adicionar" } : undefined}
          >
            {aba === "quero"
              ? "Cole o link do que você quer, coloque o preço e veja se cabe no mês."
              : aba === "comprei"
                ? "Quando você comprar algo da lista, ele aparece aqui."
                : "Quando você decidir não comprar, o valor entra no contador de dinheiro que não saiu."}
          </Vazio>
        ) : (
          <ul className="dsj-lista">
            {mostrados.map((d) => (
              <CartaoDesejo
                key={d.id}
                d={d}
                perfil={perfil}
                selecionado={selecionados.has(d.id)}
                onAlternar={() => alternar(d.id)}
                onSimular={() => simularUm(d.id)}
                onComprar={() => setComprando(d)}
                onEditar={() => { setEditandoId(d.id); setFormAberto(true); window.scrollTo?.({ top: 0, behavior: "smooth" }) }}
                onDesistir={() => { trocar(d.id, marcarDesistido(d, agora())); setSelecionados((a) => { const n = new Set(a); n.delete(d.id); return n }); onAviso("Boa! Esse valor entrou em dinheiro que não saiu") }}
                onRetomar={() => { trocar(d.id, retomar(d)); onAviso("De volta para a lista") }}
                onAindaQuero={() => { const { esperarAte: _e, ...resto } = d; trocar(d.id, resto); onAviso("Ok, sem espera") }} // eslint-disable-line no-unused-vars
                onEsperarMais={() => { trocar(d.id, esperarMais(d, agora())); onAviso("Pergunto de novo em 7 dias") }}
                onGuardar={onGuardar ? () => onGuardar(d) : null}
                onAtualizarPreco={d.link ? () => atualizarPrecoDoItem(d) : null}
                atualizando={atualizando === d.id}
                onApagar={() => setApagando(d)}
                onDesfazer={() => setDesfazendo(d)}
              />
            ))}
          </ul>
        )}
      </section>

      {comprando && (
        <ConfirmarCompra
          d={comprando}
          contas={contas}
          cartoes={cartoes}
          onCancelar={() => setComprando(null)}
          onConfirmar={(dados) => {
            onComprar(comprando, dados)
            setSelecionados((a) => { const n = new Set(a); n.delete(comprando.id); return n })
            setComprando(null)
            setAba("comprei")
          }}
        />
      )}

      {apagando && (
        <ConfirmarAcao
          titulo="Apagar este item?"
          textoConfirmar="Apagar"
          perigo
          onConfirmar={() => apagar(apagando)}
          onCancelar={() => setApagando(null)}
        >
          <p>"{apagando.nome}" sai da lista. {apagando.estado === "comprei" && apagando.compra?.transacaoIds?.length > 0 ? "O lançamento da compra no saldo continua em Transações." : ""}</p>
        </ConfirmarAcao>
      )}

      {desfazendo && (
        <ConfirmarAcao
          titulo="Desfazer a compra?"
          textoConfirmar="Desfazer"
          perigo
          onConfirmar={() => { onDesfazerCompra(desfazendo); setDesfazendo(null); setAba("quero") }}
          onCancelar={() => setDesfazendo(null)}
        >
          <p>
            "{desfazendo.nome}" volta para "Quero".
            {desfazendo.compra?.transacaoIds?.length > 0 ? " O lançamento que foi descontado do saldo também é removido." : ""}
          </p>
        </ConfirmarAcao>
      )}
    </div>
  )
}

// Linha pequena com os preços já vistos (da mais antiga para a mais nova)
function MiniHistorico({ historico }) {
  const valores = historico.map((h) => h.p)
  const min = Math.min(...valores)
  const max = Math.max(...valores)
  const L = 120, A = 28
  const x = (i) => (valores.length === 1 ? L : (i / (valores.length - 1)) * L)
  const y = (v) => (max === min ? A / 2 : A - 3 - ((v - min) / (max - min)) * (A - 6))
  const pontos = valores.map((v, i) => `${x(i).toFixed(1)},${y(v).toFixed(1)}`)
  const caiu = valores[valores.length - 1] <= valores[0]

  return (
    <svg className={`dsj-mini ${caiu ? "caiu" : "subiu"}`} viewBox={`0 0 ${L} ${A}`} role="img" aria-label={`Histórico de preço: ${valores.length} leituras`}>
      <polyline points={`0,${A} ${pontos.join(" ")} ${L},${A}`} className="area" />
      <polyline points={pontos.join(" ")} className="linha" />
      <circle cx={x(valores.length - 1)} cy={y(valores[valores.length - 1])} r="2.6" />
    </svg>
  )
}

function CartaoDesejo({ d, perfil, selecionado, onAlternar, onSimular, onComprar, onEditar, onDesistir, onRetomar, onAindaQuero, onEsperarMais, onGuardar, onApagar, onDesfazer, onAtualizarPreco, atualizando }) {
  const loja = lojaDoLink(d.link)
  const cat = infoCategoria(d.categoria)
  const faltam = diasDeEspera(d, agora())
  const acabou = esperaAcabou(d, agora())
  const variacao = variacaoPreco(d)
  const [aberto, setAberto] = useState(false)
  const mostrarAcoes = aberto || selecionado || acabou || d.estado !== "quero"

  return (
    <li
      className={`dsj-item${selecionado ? " selecionado" : ""}${d.estado !== "quero" ? " resolvido" : ""}`}
      onClick={(e) => { if (!e.target.closest("a, button, input, label")) setAberto((v) => !v) }}
    >
      <div className="dsj-foto" style={{ "--cor": cat?.cor }}>
        {d.foto ? <img src={d.foto} alt="" /> : <Icone nome="carrinho" tamanho={26} />}
      </div>

      <div className="dsj-info">
        <strong className="dsj-nome"><button type="button" aria-expanded={mostrarAcoes} onClick={() => setAberto((v) => !v)}>{d.nome}</button></strong>

        {d.link && <a href={d.link} target="_blank" rel="noopener noreferrer" className="dsj-loja">{loja || "Abrir link"}</a>}

        <b className="dsj-preco valor-privado">{brl(d.estado === "comprei" && d.compra ? d.compra.valor : d.preco)}</b>

        {d.estado === "quero" && variacao && (
          <p className={`dsj-variacao ${variacao.pct < 0 ? "caiu" : "subiu"}`}>
            {variacao.pct < 0 ? "↓" : "↑"} {Math.abs(variacao.pct)}% · era <span className="valor-privado">{brl(variacao.de)}</span>
            {d.preco === menorPreco(d) && d.historico.length > 2 ? " · menor preço visto" : ""}
          </p>
        )}

        {d.estado === "quero" && (d.historico || []).length >= 2 && <MiniHistorico historico={d.historico} />}

        <div className="dsj-meta">
          {cat && <span>{cat.nome}</span>}
          {d.estado === "comprei" && d.compra && <span>Comprei em {dataCurta(d.compra.data)}{d.compra.valor !== d.preco ? ` (era ${brl(d.preco)})` : ""}</span>}
          {d.estado === "comprei" && d.compra && d.compra.transacaoIds.length > 0 && <span className="dsj-selo">Descontado do saldo</span>}
          {d.estado === "desisti" && d.resolvidoEm && <span>Desisti em {dataCurta(d.resolvidoEm)}</span>}
        </div>

        {d.nota && <p className="dsj-nota">{d.nota}</p>}

        {d.estado === "quero" && faltam > 0 && (
          <p className="dsj-espera">Em espera: faltam {contar(faltam, "dia", "dias")} para pensar de novo</p>
        )}

        {acabou && (
          <div className="dsj-pergunta" role="group" aria-label="A espera acabou">
            <strong>Passaram 7 dias. Ainda quer?</strong>
            <div>
              <button type="button" onClick={onAindaQuero}>Ainda quero</button>
              <button type="button" onClick={onEsperarMais}>Esperar mais 7 dias</button>
              <button type="button" onClick={onDesistir}>Desisti</button>
            </div>
          </div>
        )}

      </div>

      {mostrarAcoes && <div className="dsj-acoes">
        {d.estado === "quero" && (
          <>
            <label className="dsj-marcar">
              <input type="checkbox" checked={selecionado} onChange={onAlternar} />
              Somar na simulação
            </label>
            <button type="button" onClick={onSimular}>Simular</button>
            <button type="button" className="dsj-principal" onClick={onComprar}>Comprei</button>
            {onGuardar && perfil === "pessoal" && <button type="button" onClick={onGuardar}>Guardar para isso</button>}
            {onAtualizarPreco && <button type="button" onClick={onAtualizarPreco} disabled={atualizando}>{atualizando ? "Buscando…" : "Atualizar preço"}</button>}
            <button type="button" onClick={onEditar}>Editar</button>
            {faltam === 0 && !acabou && <button type="button" onClick={onDesistir}>Desisti</button>}
          </>
        )}

        {d.estado === "comprei" && <button type="button" onClick={onDesfazer}>Desfazer compra</button>}
        {d.estado === "desisti" && <button type="button" onClick={onRetomar}>Quero de novo</button>}

        <button type="button" className="dsj-apagar" onClick={onApagar} aria-label={`Apagar ${d.nome}`}>
          <Icone nome="lixeira" tamanho={16} />
        </button>
      </div>}
    </li>
  )
}

function FormularioDesejo({ item, perfil, onCancelar, onSalvar }) {
  const [nome, setNome] = useState(item?.nome || "")
  const [preco, setPreco] = useState(item ? String(item.preco) : "")
  const [link, setLink] = useState(item?.link || "")
  const [nota, setNota] = useState(item?.nota || "")
  const [categoria, setCategoria] = useState(item?.categoria || (perfil === "negocio" ? "outros" : "compras"))
  const [foto, setFoto] = useState(item?.foto || "")
  const [esperar, setEsperar] = useState(false)
  const [erro, setErro] = useState("")
  const [lendo, setLendo] = useState(false)
  const [busca, setBusca] = useState({ estado: "", texto: "" })
  const ultimoBuscado = useRef(item?.link || "")
  const linkRef = useRef(link)
  linkRef.current = link
  const arquivo = useRef(null)
  const campoNome = useRef(null)

  useEffect(() => { campoNome.current?.focus() }, [])

  const categorias = categoriasPara("saida")

  async function escolherFoto(e) {
    const f = e.target.files?.[0]
    e.target.value = ""
    if (!f) return

    setLendo(true)
    setErro("")

    try {
      setFoto(await fotoDeProduto(f))
    } catch (x) {
      setErro(x instanceof Error ? x.message : "Não consegui usar essa imagem.")
    } finally {
      setLendo(false)
    }
  }

  // Lê título, preço e foto do link e preenche só o que ainda está vazio
  async function buscarDoLink(forcar = false) {
    const limpo = limparLink(linkRef.current)

    if (!limpo || busca.estado === "lendo" || (!forcar && limpo === ultimoBuscado.current)) return

    ultimoBuscado.current = limpo
    setBusca({ estado: "lendo", texto: "Buscando dados do produto…" })

    const r = await buscarPreview(limpo)

    if (!r.ok) {
      setBusca({ estado: "erro", texto: r.erro })
      return
    }

    const preenchidos = []

    if (r.titulo && !nome.trim()) { setNome(r.titulo.slice(0, LIMITE_NOME_DESEJO)); preenchidos.push("nome") }
    if (r.preco && !String(preco).trim()) { setPreco(String(r.preco)); preenchidos.push("preço") }

    if (r.foto && !foto) {
      try {
        setFoto(await fotoDeProduto(await arquivoDeDataUrl(r.foto)))
        preenchidos.push("foto")
      } catch { /* sem foto: segue */ }
    }

    setBusca(
      preenchidos.length
        ? { estado: "ok", texto: `Preenchi ${preenchidos.join(", ")} a partir de ${r.loja || "o link"}. Confira antes de guardar.` }
        : { estado: "ok", texto: "Li o link, mas os campos já estavam preenchidos." }
    )
  }

  function enviar(e) {
    e.preventDefault()

    const problema = validarDesejo({ nome, preco, link })

    if (problema) {
      setErro(problema)
      return
    }

    setErro("")
    onSalvar({ nome, preco, link, nota, categoria, foto, esperar: !item && esperar })
  }

  return (
    <section className="rel-bloco" aria-labelledby="dsj-form">
      <div className="rel-topo"><h3 id="dsj-form">{item ? "Editar item" : "Novo item"}</h3></div>

      <form className="grp-form dsj-form" onSubmit={enviar} noValidate>
        <div className="plan-campo">
          <label htmlFor="dsj-nome">O que você quer?</label>
          <div className="plan-entrada">
            <input id="dsj-nome" ref={campoNome} type="text" maxLength={LIMITE_NOME_DESEJO} placeholder="Tênis, fone, curso…" value={nome} onChange={(e) => setNome(e.target.value)} />
          </div>
        </div>

        <div className="grp-duplo">
          <div className="plan-campo">
            <label htmlFor="dsj-preco">Preço (R$)</label>
            <div className="plan-entrada">
              <input id="dsj-preco" type="number" inputMode="decimal" min="0" step="0.01" placeholder="0,00" value={preco} onChange={(e) => setPreco(e.target.value)} />
            </div>
          </div>

          <div className="plan-campo">
            <label htmlFor="dsj-cat">Categoria</label>
            <div className="plan-entrada">
              <select id="dsj-cat" value={categoria} onChange={(e) => setCategoria(e.target.value)}>
                {categorias.map(([chave, info]) => <option key={chave} value={chave}>{info.nome}</option>)}
              </select>
            </div>
          </div>
        </div>

        <div className="plan-campo">
          <label htmlFor="dsj-link">Link do produto (opcional)</label>
          <div className="plan-entrada">
            <input
              id="dsj-link"
              type="url"
              inputMode="url"
              placeholder="https://…"
              value={link}
              onChange={(e) => setLink(e.target.value)}
              onBlur={() => buscarDoLink()}
              onPaste={() => setTimeout(() => buscarDoLink(), 60)}
            />
          </div>

          {limparLink(link) && (
            <div className="dsj-busca">
              <button type="button" onClick={() => buscarDoLink(true)} disabled={busca.estado === "lendo"}>
                {busca.estado === "lendo" ? "Buscando…" : "Buscar dados do link"}
              </button>
              {busca.texto && <p className={`dsj-busca-texto ${busca.estado}`} role="status">{busca.texto}</p>}
            </div>
          )}
        </div>

        <div className="plan-campo">
          <label htmlFor="dsj-nota">Observação (opcional)</label>
          <div className="plan-entrada">
            <input id="dsj-nota" type="text" maxLength={LIMITE_NOTA_DESEJO} placeholder="Tamanho, cor, loja mais barata…" value={nota} onChange={(e) => setNota(e.target.value)} />
          </div>
        </div>

        <div className="dsj-foto-campo">
          <div className="dsj-foto grande">
            {foto ? <img src={foto} alt="Foto do produto" /> : <Icone nome="camera" tamanho={26} />}
          </div>

          <div>
            <input ref={arquivo} id="dsj-arquivo" type="file" accept="image/*" hidden onChange={escolherFoto} />
            <button type="button" onClick={() => arquivo.current?.click()} disabled={lendo}>{lendo ? "Reduzindo…" : foto ? "Trocar foto" : "Adicionar foto"}</button>
            {foto && <button type="button" onClick={() => setFoto("")}>Remover foto</button>}
            <p className="rel-sub">Use um print ou a foto do produto. O app reduz a imagem para ocupar pouco espaço.</p>
          </div>
        </div>

        {!item && (
          <label className="dsj-marcar">
            <input type="checkbox" checked={esperar} onChange={(e) => setEsperar(e.target.checked)} />
            Esperar 7 dias antes de decidir (eu pergunto "ainda quer?")
          </label>
        )}

        {erro && <p className="gc-erro" role="alert">{erro}</p>}

        <div className="dsj-form-botoes">
          <button type="submit" className="neg-salvar">{item ? "Salvar" : "Guardar item"}</button>
          <button type="button" className="grp-link" onClick={onCancelar}>Cancelar</button>
        </div>
      </form>
    </section>
  )
}

function ConfirmarCompra({ d, contas, cartoes, onCancelar, onConfirmar }) {
  const [valor, setValor] = useState(String(d.preco))
  const [data, setData] = useState(hojeLocal())
  const [descontar, setDescontar] = useState(true)
  const [categoria, setCategoria] = useState(d.categoria)
  const [contaId, setContaId] = useState("")
  const [cartaoId, setCartaoId] = useState("")
  const [parcelas, setParcelas] = useState("1")
  const [erro, setErro] = useState("")
  const primeiro = useRef(null)

  useEffect(() => {
    primeiro.current?.focus()
    const aoTeclar = (e) => { if (e.key === "Escape") onCancelar() }
    window.addEventListener("keydown", aoTeclar)
    return () => window.removeEventListener("keydown", aoTeclar)
  }, [onCancelar])

  const categorias = categoriasPara("saida")

  function enviar(e) {
    e.preventDefault()

    const n = Number(String(valor).replace(",", "."))

    if (!(n > 0)) {
      setErro("Informe o valor que você pagou.")
      return
    }

    if (!data) {
      setErro("Informe a data da compra.")
      return
    }

    onConfirmar({ valor: n, data, descontar, categoria, contaId, cartaoId, parcelas: Math.floor(Number(parcelas)) || 1 })
  }

  return (
    <div className="ajuda-fundo" onClick={onCancelar}>
      <div className="ajuda-janela confirmar-janela dsj-janela" role="dialog" aria-modal="true" aria-labelledby="dsj-comprei" onClick={(e) => e.stopPropagation()}>
        <h2 id="dsj-comprei">Confirmar compra</h2>

        <form className="grp-form" onSubmit={enviar} noValidate>
          <p className="rel-sub">{d.nome}</p>

          <div className="grp-duplo">
            <div className="plan-campo">
              <label htmlFor="dsj-pago">Valor pago (R$)</label>
              <div className="plan-entrada">
                <input id="dsj-pago" ref={primeiro} type="number" inputMode="decimal" min="0" step="0.01" value={valor} onChange={(e) => setValor(e.target.value)} />
              </div>
            </div>

            <div className="plan-campo">
              <label htmlFor="dsj-data">Data</label>
              <div className="plan-entrada">
                <input id="dsj-data" type="date" value={data} onChange={(e) => setData(e.target.value)} />
              </div>
            </div>
          </div>

          <label className="dsj-marcar">
            <input type="checkbox" checked={descontar} onChange={(e) => setDescontar(e.target.checked)} />
            Descontar do saldo do app (cria uma saída em Transações)
          </label>

          {!descontar && <p className="rel-sub">A compra fica só registrada aqui. Use esta opção se você já lançou esse gasto em Transações.</p>}

          {descontar && (
            <>
              <div className="plan-campo">
                <label htmlFor="dsj-cat2">Categoria</label>
                <div className="plan-entrada">
                  <select id="dsj-cat2" value={categoria} onChange={(e) => setCategoria(e.target.value)}>
                    {categorias.map(([chave, info]) => <option key={chave} value={chave}>{info.nome}</option>)}
                  </select>
                </div>
              </div>

              {contas.length > 0 && (
                <div className="plan-campo">
                  <label htmlFor="dsj-conta">Conta</label>
                  <div className="plan-entrada">
                    <select id="dsj-conta" value={contaId} onChange={(e) => setContaId(e.target.value)}>
                      <option value="">Sem conta</option>
                      {contas.map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}
                    </select>
                  </div>
                </div>
              )}

              {cartoes.length > 0 && (
                <div className="plan-campo">
                  <label htmlFor="dsj-cartao">Cartão</label>
                  <div className="plan-entrada">
                    <select id="dsj-cartao" value={cartaoId} onChange={(e) => setCartaoId(e.target.value)}>
                      <option value="">Sem cartão</option>
                      {cartoes.map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}
                    </select>
                  </div>
                </div>
              )}

              <div className="plan-campo">
                <label htmlFor="dsj-parc">Parcelas</label>
                <div className="plan-entrada">
                  <select id="dsj-parc" value={parcelas} onChange={(e) => setParcelas(e.target.value)}>
                    {Array.from({ length: 12 }, (_, i) => i + 1).map((n) => <option key={n} value={n}>{n === 1 ? "À vista" : `${n}x`}</option>)}
                  </select>
                </div>
              </div>
            </>
          )}

          {erro && <p className="gc-erro" role="alert">{erro}</p>}

          <div className="confirmar-botoes">
            <button type="button" className="btn-cancelar" onClick={onCancelar}>Cancelar</button>
            <button type="submit" className="btn-confirmar">Confirmar compra</button>
          </div>
        </form>
      </div>
    </div>
  )
}

export default Desejos
