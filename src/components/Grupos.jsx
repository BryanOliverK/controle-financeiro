import { useMemo, useState } from "react"
import Icone from "./Icone"
import Vazio from "./Vazio"
import ConfirmarAcao from "./ConfirmarAcao"
import { useGrupos } from "../hooks/useGrupos"
import { brl, contar } from "../utils/formatar"
import { iniciais, primeiroNome } from "../utils/perfil"
import {
  MAX_MEMBROS,
  calcularSaldos,
  codigoValido,
  dividirIgual,
  dividirPercentual,
  formatarCodigo,
  montarAcerto,
  montarDespesa,
  sugerirAcertos,
  totalGasto
} from "../utils/grupo"

const hojeInput = () => {
  const d = new Date()

  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`
}

const dataDoInput = (v) => (v ? new Date(`${v}T12:00:00`).toISOString() : new Date().toISOString())

const dataCurta = (iso) => {
  const d = new Date(iso)

  return Number.isNaN(d.getTime()) ? "" : d.toLocaleDateString("pt-BR", { day: "2-digit", month: "short" })
}

function novoId() {
  return globalThis.crypto?.randomUUID?.() || `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`
}

// Grupos de despesas divididas: casal, república, viagem.
// onLancarParte({ descricao, valor, data }): cria uma saída no app pessoal.
function Grupos({ usuario, onLancarParte, onAviso }) {
  const g = useGrupos({ usuario })
  const meuUid = usuario.uid
  const meuNome = primeiroNome(usuario.displayName) || "Eu"

  const [criando, setCriando] = useState(false)
  const [nomeNovo, setNomeNovo] = useState("")
  const [codigo, setCodigo] = useState("")
  const [ocupado, setOcupado] = useState(false)

  const nomes = useMemo(() => Object.fromEntries(g.membros.map((m) => [m.uid, m.nome])), [g.membros])
  const uids = useMemo(() => g.membros.map((m) => m.uid), [g.membros])
  const nome = (u) => (u === meuUid ? "Você" : nomes[u] || "Ex-membro")

  const saldos = useMemo(() => calcularSaldos(g.lancamentos, uids), [g.lancamentos, uids])
  const acertos = useMemo(() => sugerirAcertos(saldos), [saldos])
  const meuSaldo = saldos[meuUid] || 0

  async function enviar(e, acao) {
    e.preventDefault()

    if (ocupado) return

    setOcupado(true)
    await acao()
    setOcupado(false)
  }

  // ---------- Sem grupo aberto ----------
  if (!g.aberto) {
    return (
      <div className="grp">
        {g.erro && <p className="grp-erro" role="alert">{g.erro}</p>}

        {g.carregandoLista ? (
          <p className="rel-sub">Carregando seus grupos…</p>
        ) : (
          <>
            {g.lista.length > 0 && (
              <section className="rel-bloco" aria-labelledby="grp-meus">
                <div className="rel-topo"><h3 id="grp-meus">Seus grupos</h3></div>

                <ul className="grp-lista">
                  {g.lista.map((x) => (
                    <li key={x.id}>
                      <button type="button" onClick={() => g.abrir(x.id)}>
                        <span className="grp-icone"><Icone nome="grupo" tamanho={20} /></span>
                        <strong>{x.nome}</strong>
                        <Icone nome="voltar" tamanho={16} />
                      </button>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {g.lista.length === 0 && (
              <Vazio icone="grupo" titulo="Dividam as despesas em grupo">
                Crie um grupo para casal, república ou viagem. Cada um lança o que pagou e o app mostra quem deve quanto a quem.
              </Vazio>
            )}

            <section className="rel-bloco" aria-labelledby="grp-novo">
              <div className="rel-topo"><h3 id="grp-novo">Criar um grupo</h3></div>

              <form className="grp-form-linha" onSubmit={(e) => enviar(e, async () => { if (await g.criar(nomeNovo, meuNome)) setNomeNovo("") })}>
                <div className="plan-campo">
                  <label htmlFor="grp-nome">Nome do grupo</label>
                  <div className="plan-entrada">
                    <input id="grp-nome" type="text" maxLength={40} placeholder="Ex.: Casa, Viagem, Nós dois" value={nomeNovo} onChange={(e) => setNomeNovo(e.target.value)} />
                  </div>
                </div>

                <button type="submit" className="neg-salvar" disabled={ocupado}>Criar</button>
              </form>
            </section>

            <section className="rel-bloco" aria-labelledby="grp-entrar">
              <div className="rel-topo"><h3 id="grp-entrar">Entrar com um código</h3></div>

              <p className="rel-sub">Quem criou o grupo gera um código de convite e manda para você.</p>

              <form className="grp-form-linha" onSubmit={(e) => enviar(e, async () => { if (await g.entrar(codigo, meuNome)) setCodigo("") })}>
                <div className="plan-campo">
                  <label htmlFor="grp-codigo">Código de convite</label>
                  <div className="plan-entrada">
                    <input
                      id="grp-codigo"
                      type="text"
                      autoCapitalize="characters"
                      autoComplete="off"
                      spellCheck={false}
                      placeholder="K7M4-9QXP"
                      value={codigo}
                      onChange={(e) => setCodigo(formatarCodigo(e.target.value))}
                    />
                  </div>
                </div>

                <button type="submit" className="neg-salvar" disabled={ocupado || !codigoValido(codigo)}>Entrar</button>
              </form>
            </section>
          </>
        )}
      </div>
    )
  }

  // ---------- Grupo aberto ----------
  return (
    <div className="grp">
      <button type="button" className="grp-voltar" onClick={() => g.abrir("")}>
        <span className="grp-voltar-seta"><Icone nome="chevronDireita" tamanho={18} /></span> Grupos
      </button>

      {g.erro && <p className="grp-erro" role="alert">{g.erro}</p>}

      {g.indisponivel || (!g.carregandoGrupo && !g.grupo) ? (
        <Vazio icone="alerta" titulo="Grupo indisponível" acao={{ texto: "Tirar da minha lista", onClick: () => g.esquecer(g.aberto) }}>
          Esse grupo foi excluído ou você não faz mais parte dele.
        </Vazio>
      ) : g.carregandoGrupo || !g.grupo ? (
        <p className="rel-sub">Carregando o grupo…</p>
      ) : (
        <DetalheGrupo
          g={g}
          meuUid={meuUid}
          meuNome={meuNome}
          nome={nome}
          uids={uids}
          saldos={saldos}
          acertos={acertos}
          meuSaldo={meuSaldo}
          onLancarParte={onLancarParte}
          onAviso={onAviso}
        />
      )}
    </div>
  )
}

const CORES_AVATAR = ["#2f6fb5", "#7a5aa8", "#c27a3b", "#5e8ca3", "#0b8f6c", "#c5362e"]

function DetalheGrupo({ g, meuUid, meuNome, nome, uids, saldos, acertos, meuSaldo, onLancarParte, onAviso }) {
  const [descricao, setDescricao] = useState("")
  const [valor, setValor] = useState("")
  const [pagoPor, setPagoPor] = useState(meuUid)
  const [data, setData] = useState(hojeInput())
  const [modo, setModo] = useState("igual")
  const [quem, setQuem] = useState(() => Object.fromEntries(uids.map((u) => [u, true])))
  const [pct, setPct] = useState({})
  const [erroForm, setErroForm] = useState("")
  const [ocupado, setOcupado] = useState(false)
  const [convite, setConvite] = useState(null)
  const [apagar, setApagar] = useState(null)
  const [confirmando, setConfirmando] = useState("")
  const [novaAberta, setNovaAberta] = useState(false)

  const souCriador = g.grupo.criador === meuUid
  const maiorSaldo = Math.max(0, ...g.membros.map((m) => Math.abs(saldos[m.uid] || 0)))
  const total = totalGasto(g.lancamentos)

  // Quem entrou depois ainda não tem marca: conta como participante por padrão
  const participa = (u) => quem[u] !== false
  const participantes = uids.filter(participa)

  async function salvarDespesa(e) {
    e.preventDefault()
    setErroForm("")

    const v = Number(String(valor).replace(",", "."))

    let divisao

    if (modo === "igual") {
      divisao = dividirIgual(v, participantes)
    } else {
      const base = Object.fromEntries(uids.map((u) => [u, pct[u] === undefined ? (100 / uids.length) : Number(String(pct[u]).replace(",", "."))]))

      divisao = dividirPercentual(v, base)

      if (!divisao) {
        setErroForm("As porcentagens precisam somar 100%.")
        return
      }
    }

    if (!divisao) {
      setErroForm(participantes.length === 0 ? "Marque pelo menos uma pessoa na divisão." : "Informe um valor maior que zero.")
      return
    }

    const lancamento = montarDespesa({ id: novoId(), descricao, valor: v, pagoPor, divisao, data: dataDoInput(data), criadoPor: meuUid }, uids)

    if (!lancamento) {
      setErroForm("Confira a descrição e o valor.")
      return
    }

    setOcupado(true)

    if (await g.adicionarLancamento(g.grupo.id, lancamento)) {
      setDescricao("")
      setValor("")
      setPct({})
      onAviso?.(`Despesa de ${brl(lancamento.valor)} adicionada ao grupo`)
    }

    setOcupado(false)
  }

  async function registrarAcerto(passo) {
    const a = montarAcerto({ id: novoId(), de: passo.de, para: passo.para, valor: passo.valor, data: new Date().toISOString(), criadoPor: meuUid }, uids)

    if (a && (await g.adicionarLancamento(g.grupo.id, a))) {
      onAviso?.(`Acerto de ${brl(a.valor)} registrado`)
    }
  }

  async function gerarConvite() {
    const c = await g.convidar(g.grupo.id, g.grupo.nome, meuNome)

    if (c) setConvite(c)
  }

  async function copiar() {
    const texto = `Entre no meu grupo "${g.grupo.nome}" no Controle Financeiro com o código ${formatarCodigo(convite.codigo)}`

    try {
      await navigator.clipboard.writeText(texto)
      onAviso?.("Convite copiado")
    } catch {
      onAviso?.("Não deu para copiar; selecione o código e copie.", "erro")
    }
  }

  async function cancelarConvite() {
    if (await g.revogarConvite(convite.codigo) !== null) setConvite(null)
  }

  const texto = meuSaldo > 0.004 ? `Você tem ${brl(meuSaldo)} a receber` : meuSaldo < -0.004 ? `Você deve ${brl(-meuSaldo)}` : "Tudo certo: ninguém deve nada"

  return (
    <>
      <header className="grp-topo">
        <h2 className="grp-titulo" id="grp-titulo">{g.grupo.nome}</h2>

        <div className="grp-membros-linha" aria-label="Membros">
          <span className="grp-avatares">
            {g.membros.map((m, i) => (
              <span key={m.uid} className="grp-av" style={{ background: CORES_AVATAR[i % CORES_AVATAR.length] }} title={m.uid === meuUid ? `${m.nome} (você)` : m.nome}>
                {iniciais(m.nome, "").slice(0, 1)}
              </span>
            ))}
          </span>
          <span className="grp-quantos">{contar(g.membros.length, "pessoa", "pessoas")}</span>
        </div>
      </header>

      <section className="grp-saldo-bloco" aria-labelledby="grp-saldo">
        <p className="grp-rotulo" id="grp-saldo">
          {meuSaldo > 0.004 ? "No total, você tem a receber" : meuSaldo < -0.004 ? "No total, você deve" : "Tudo certo: ninguém deve nada"}
        </p>

        <p className={meuSaldo < -0.004 ? "grp-saldo grp-deve" : meuSaldo > 0.004 ? "grp-saldo grp-recebe" : "grp-saldo"}>
          <span className="valor-privado">{brl(Math.abs(meuSaldo))}</span>
        </p>

        {maiorSaldo > 0.004 && (
          <div className="grp-eixo" role="list" aria-label="Saldo de cada pessoa">
            {g.membros.map((m) => {
              const v = saldos[m.uid] || 0
              const larg = Math.round((Math.abs(v) / maiorSaldo) * 62)
              const positivo = v > 0.004
              const negativo = v < -0.004

              return (
                <div className="grp-pessoa" role="listitem" key={m.uid}>
                  <span className="grp-pessoa-nome">{m.uid === meuUid ? `${m.nome} (você)` : m.nome}</span>

                  {negativo && (
                    <>
                      <span className="grp-barra grp-esq"><i style={{ width: `${larg}%` }} /></span>
                      <span className="grp-valor valor-privado" style={{ right: `calc(50% + ${larg / 2}% + 8px)` }}>−{brl(-v)}</span>
                    </>
                  )}

                  {positivo && (
                    <>
                      <span className="grp-barra grp-dir"><i style={{ width: `${larg}%` }} /></span>
                      <span className="grp-valor valor-privado" style={{ left: `calc(50% + ${larg / 2}% + 8px)` }}>+{brl(v)}</span>
                    </>
                  )}

                  {!positivo && !negativo && <span className="grp-valor grp-quites" style={{ left: "calc(50% + 12px)" }}>quites</span>}
                </div>
              )
            })}
          </div>
        )}
      </section>

      <section className="grp-bloco" aria-labelledby="grp-quem-paga">
        <h3 className="grp-sec" id="grp-quem-paga">Quem paga quem</h3>

        {acertos.map((a) => (
          <div className="grp-acerto-linha" key={`${a.de}-${a.para}`}>
            <div>
              <b>{nome(a.de)}</b> paga <b>{nome(a.para)}</b>
              <span className="grp-acerto-valor valor-privado">{brl(a.valor)}</span>
            </div>
            <button type="button" className="btn-contorno" onClick={() => registrarAcerto(a)}>Registrar pagamento</button>
          </div>
        ))}

        {acertos.length === 0 && <p className="rel-sub">{g.lancamentos.length > 0 ? "Está tudo acertado." : "Quando houver despesas, aparece aqui quem paga quem."}</p>}
      </section>



      <section className="grp-bloco" aria-labelledby="grp-hist">
        <h3 className="grp-sec" id="grp-hist">Despesas do grupo</h3>

        {g.lancamentos.length === 0 && <p className="rel-sub">Nenhuma despesa ainda. Adicione a primeira abaixo.</p>}

        {g.lancamentos.map((l) => (
          <div key={l.id} className={l.tipo === "acerto" ? "grp-linha grp-acerto" : "grp-linha"}>
            <div className="grp-linha-topo">
              <span className="grp-linha-nome">
                {l.tipo === "acerto" ? `${nome(l.de)} pagou ${nome(l.para)}` : l.descricao}
                {l.tipo !== "acerto" && <small>{nome(l.pagoPor)} pagou</small>}
              </span>
              <i className="pontos" />
              <span className="grp-linha-valor valor-privado">{brl(l.valor)}</span>
            </div>

            <div className="grp-linha-baixo">
              <small>
                {l.tipo !== "acerto" && <>sua parte {brl(l.divisao[meuUid] || 0)} · </>}
                {dataCurta(l.data)}
              </small>

              {l.tipo === "despesa" && onLancarParte && (l.divisao[meuUid] || 0) > 0 && (
                <button type="button" className="grp-link" onClick={() => onLancarParte({ descricao: `${l.descricao} (${g.grupo.nome})`, valor: l.divisao[meuUid], data: l.data })}>
                  Lançar minha parte
                </button>
              )}

              <button type="button" className="grp-link grp-apagar" aria-label={`Apagar ${l.tipo === "acerto" ? "acerto" : l.descricao}`} onClick={() => setApagar(l)}>
                <Icone nome="lixeira" tamanho={14} />
              </button>
            </div>
          </div>
        ))}

        <button type="button" className="btn-contorno largo" aria-expanded={novaAberta} onClick={() => setNovaAberta((v) => !v)}>
          Nova despesa
        </button>

      {novaAberta && <section className="rel-bloco" aria-labelledby="grp-nova">
        <div className="rel-topo"><h3 id="grp-nova">Nova despesa</h3></div>

        <form className="grp-form" onSubmit={salvarDespesa}>
          <div className="plan-campo">
            <label htmlFor="grp-desc">O que foi?</label>
            <div className="plan-entrada">
              <input id="grp-desc" type="text" maxLength={60} placeholder="Mercado, aluguel, jantar…" value={descricao} onChange={(e) => setDescricao(e.target.value)} />
            </div>
          </div>

          <div className="grp-duplo">
            <div className="plan-campo">
              <label htmlFor="grp-valor">Valor (R$)</label>
              <div className="plan-entrada">
                <input id="grp-valor" type="number" inputMode="decimal" min="0" step="0.01" placeholder="0,00" value={valor} onChange={(e) => setValor(e.target.value)} />
              </div>
            </div>

            <div className="plan-campo">
              <label htmlFor="grp-data">Data</label>
              <div className="plan-entrada">
                <input id="grp-data" type="date" value={data} onChange={(e) => setData(e.target.value)} />
              </div>
            </div>
          </div>

          <div className="plan-campo">
            <label htmlFor="grp-pagou">Quem pagou?</label>
            <div className="plan-entrada">
              <select id="grp-pagou" value={pagoPor} onChange={(e) => setPagoPor(e.target.value)}>
                {uids.map((u) => <option key={u} value={u}>{nome(u)}</option>)}
              </select>
            </div>
          </div>

          <fieldset className="grp-divisao">
            <legend>Como dividir?</legend>

            <div className="grp-modos" role="radiogroup" aria-label="Como dividir">
              <label className={modo === "igual" ? "ativo" : ""}>
                <input type="radio" name="grp-modo" checked={modo === "igual"} onChange={() => setModo("igual")} /> Igualmente
              </label>

              <label className={modo === "pct" ? "ativo" : ""}>
                <input type="radio" name="grp-modo" checked={modo === "pct"} onChange={() => setModo("pct")} /> Por porcentagem
              </label>
            </div>

            {modo === "igual" ? (
              <ul className="grp-quem">
                {uids.map((u) => (
                  <li key={u}>
                    <label>
                      <input type="checkbox" checked={participa(u)} onChange={(e) => setQuem({ ...quem, [u]: e.target.checked })} /> {nome(u)}
                    </label>
                  </li>
                ))}
              </ul>
            ) : (
              <ul className="grp-quem">
                {uids.map((u) => (
                  <li key={u}>
                    <label>
                      {nome(u)}
                      <span className="grp-pct">
                        <input
                          type="number"
                          inputMode="decimal"
                          min="0"
                          max="100"
                          step="0.01"
                          aria-label={`Porcentagem de ${nome(u)}`}
                          value={pct[u] === undefined ? String(Math.round((10000 / uids.length)) / 100) : pct[u]}
                          onChange={(e) => setPct({ ...pct, [u]: e.target.value })}
                        /> %
                      </span>
                    </label>
                  </li>
                ))}
              </ul>
            )}
          </fieldset>

          {erroForm && <p className="grp-erro" role="alert">{erroForm}</p>}

          <button type="submit" className="neg-salvar" disabled={ocupado}>Adicionar despesa</button>
        </form>
      </section>}
      </section>

      {uids.length >= MAX_MEMBROS ? (
        <p className="rel-sub">O grupo já está com {MAX_MEMBROS} pessoas.</p>
      ) : (
        <section className="grp-ingresso" aria-labelledby="grp-conv">
          <div>
            <small id="grp-conv">{convite ? "Convide alguém com este código" : "Convidar alguém"}</small>
            {convite
              ? <strong className="grp-codigo" aria-label="Código de convite">{formatarCodigo(convite.codigo)}</strong>
              : <span className="grp-ingresso-texto">Gere um código e mande por WhatsApp.</span>}
          </div>

          {convite
            ? <button type="button" className="btn-contorno claro" onClick={copiar}><Icone nome="copiar" tamanho={16} /> Copiar</button>
            : <button type="button" className="btn-contorno claro" onClick={gerarConvite}>Gerar código</button>}

          <div className="grp-picote" />

          <div className="grp-ingresso-rodape">
            {convite
              ? <>Vale por 7 dias. Só entra quem tiver o código. <button type="button" className="grp-link" onClick={cancelarConvite}>Cancelar convite</button></>
              : "Vale por 7 dias. A pessoa digita em Grupos → Entrar com um código."}
          </div>
        </section>
      )}

      <section className="rel-bloco" aria-labelledby="grp-sair">
        <div className="rel-topo"><h3 id="grp-sair">Sair do grupo</h3></div>

        <div className="grp-perigo">
          <button type="button" className="grp-link" onClick={() => setConfirmando("sair")}>Sair deste grupo</button>

          {souCriador && <button type="button" className="grp-link grp-link-perigo" onClick={() => setConfirmando("excluir")}>Excluir grupo para todos</button>}
        </div>
      </section>

      {apagar && (
        <ConfirmarAcao
          titulo="Apagar este lançamento?"
          textoConfirmar="Apagar"
          perigo
          onConfirmar={async () => { const l = apagar; setApagar(null); await g.removerLancamento(g.grupo.id, l.id) }}
          onCancelar={() => setApagar(null)}
        >
          {apagar.tipo === "acerto" ? "O acerto some e os saldos voltam a contar essa dívida." : `"${apagar.descricao}" some para todos do grupo e os saldos são recalculados.`}
        </ConfirmarAcao>
      )}

      {confirmando === "sair" && (
        <ConfirmarAcao
          titulo="Sair do grupo?"
          textoConfirmar="Sair"
          perigo
          onConfirmar={async () => { setConfirmando(""); await g.sair(g.grupo.id) }}
          onCancelar={() => setConfirmando("")}
        >
          Você deixa de ver o grupo. As despesas que você lançou continuam lá para os outros. Para voltar, precisa de um novo convite.
        </ConfirmarAcao>
      )}

      {confirmando === "excluir" && (
        <ConfirmarAcao
          titulo="Excluir o grupo para todos?"
          textoConfirmar="Excluir grupo"
          perigo
          onConfirmar={async () => { setConfirmando(""); await g.excluir(g.grupo.id) }}
          onCancelar={() => setConfirmando("")}
        >
          O grupo e todos os lançamentos somem para todas as pessoas e não dá para desfazer.
        </ConfirmarAcao>
      )}
    </>
  )
}

export default Grupos
