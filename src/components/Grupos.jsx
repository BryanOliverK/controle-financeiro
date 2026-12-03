import { useMemo, useState } from "react"
import Icone from "./Icone"
import Vazio from "./Vazio"
import ConfirmarAcao from "./ConfirmarAcao"
import { useGrupos } from "../hooks/useGrupos"
import { brl } from "../utils/formatar"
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
        <Icone nome="voltar" tamanho={16} /> Todos os grupos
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

  const souCriador = g.grupo.criador === meuUid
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
      <section className="rel-bloco" aria-labelledby="grp-titulo">
        <div className="rel-topo"><h3 id="grp-titulo">{g.grupo.nome}</h3></div>

        <ul className="grp-membros" aria-label="Membros">
          {g.membros.map((m) => (
            <li key={m.uid}>
              <span className="grp-avatar" aria-hidden="true">{iniciais(m.nome, "")}</span>
              {m.uid === meuUid ? `${m.nome} (você)` : m.nome}
            </li>
          ))}
        </ul>

        <p className="rel-sub">Total gasto no grupo: <strong>{brl(total)}</strong></p>
      </section>

      <section className="rel-bloco" aria-labelledby="grp-saldo">
        <div className="rel-topo"><h3 id="grp-saldo">Quem deve quem</h3></div>

        <p className={meuSaldo < -0.004 ? "grp-saldo grp-deve" : meuSaldo > 0.004 ? "grp-saldo grp-recebe" : "grp-saldo"}>{texto}</p>

        {acertos.length > 0 && (
          <ul className="grp-acertos">
            {acertos.map((a) => (
              <li key={`${a.de}-${a.para}`}>
                <span>{nome(a.de)} → {nome(a.para)}: <strong>{brl(a.valor)}</strong></span>

                <button type="button" onClick={() => registrarAcerto(a)}>Registrar que foi pago</button>
              </li>
            ))}
          </ul>
        )}

        {acertos.length === 0 && g.lancamentos.length > 0 && <p className="rel-sub">Está tudo acertado.</p>}
      </section>

      <section className="rel-bloco" aria-labelledby="grp-nova">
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
      </section>

      <section className="rel-bloco" aria-labelledby="grp-hist">
        <div className="rel-topo"><h3 id="grp-hist">Lançamentos</h3></div>

        {g.lancamentos.length === 0 ? (
          <p className="rel-sub">Nenhuma despesa ainda. Adicione a primeira acima.</p>
        ) : (
          <ul className="grp-hist">
            {g.lancamentos.map((l) => (
              <li key={l.id} className={l.tipo === "acerto" ? "grp-item grp-acerto" : "grp-item"}>
                <div className="grp-item-info">
                  {l.tipo === "acerto" ? (
                    <strong>{nome(l.de)} pagou {nome(l.para)}</strong>
                  ) : (
                    <>
                      <strong>{l.descricao}</strong>
                      <small>{nome(l.pagoPor)} pagou · sua parte {brl(l.divisao[meuUid] || 0)}</small>
                    </>
                  )}

                  <small>{dataCurta(l.data)}</small>
                </div>

                <div className="grp-item-dir">
                  <b>{brl(l.valor)}</b>

                  <div className="grp-item-acoes">
                    {l.tipo === "despesa" && onLancarParte && (l.divisao[meuUid] || 0) > 0 && (
                      <button type="button" onClick={() => onLancarParte({ descricao: `${l.descricao} (${g.grupo.nome})`, valor: l.divisao[meuUid], data: l.data })}>
                        Lançar minha parte
                      </button>
                    )}

                    <button type="button" className="grp-apagar" aria-label={`Apagar ${l.tipo === "acerto" ? "acerto" : l.descricao}`} onClick={() => setApagar(l)}>
                      <Icone nome="lixeira" tamanho={16} />
                    </button>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="rel-bloco" aria-labelledby="grp-conv">
        <div className="rel-topo"><h3 id="grp-conv">Convidar alguém</h3></div>

        {uids.length >= MAX_MEMBROS ? (
          <p className="rel-sub">O grupo já está com {MAX_MEMBROS} pessoas.</p>
        ) : convite ? (
          <div className="grp-convite">
            <p className="rel-sub">Mande este código. Vale por 7 dias e dá para usar mais de uma vez.</p>

            <strong className="grp-codigo" aria-label="Código de convite">{formatarCodigo(convite.codigo)}</strong>

            <div className="grp-convite-acoes">
              <button type="button" className="neg-salvar" onClick={copiar}>Copiar convite</button>
              <button type="button" className="grp-link" onClick={cancelarConvite}>Cancelar convite</button>
            </div>
          </div>
        ) : (
          <>
            <p className="rel-sub">Gere um código e mande por WhatsApp. A pessoa digita em Grupos → Entrar com um código.</p>
            <button type="button" className="neg-salvar" onClick={gerarConvite}>Gerar código de convite</button>
          </>
        )}
      </section>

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
