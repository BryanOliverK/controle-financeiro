import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import Guilhoche from "./Guilhoche"
import MarcaCedula from "./MarcaCedula"
import { brl } from "../utils/formatar"
import {
  PASSOS, TOTAL_PASSOS, limitarPasso, demoRapido, META_EXEMPLO, nivelMeta,
  CAIXINHA_META, guardarNaCaixinha, SALDO_EXEMPLO, vereditoCompra, dividirConta,
  APORTE_EXEMPLO, projetarAporte, curvaAporte
} from "../utils/tutorial"

// ---------- hooks pequenos ----------

// Conta de 0 até o valor, devagar. Sem movimento, mostra direto.
function useContagem(alvo, ativo = true, ms = 900) {
  const [v, setV] = useState(ativo ? 0 : alvo)

  useEffect(() => {
    if (!ativo) { setV(alvo); return }
    let raf, ini
    const de = 0
    function quadro(t) {
      ini = ini ?? t
      const p = Math.min(1, (t - ini) / ms)
      setV(de + (alvo - de) * (1 - Math.pow(1 - p, 3)))
      if (p < 1) raf = requestAnimationFrame(quadro)
    }
    raf = requestAnimationFrame(quadro)
    return () => cancelAnimationFrame(raf)
  }, [alvo, ativo, ms])

  return v
}

// Digita um texto letra por letra
function useDigitando(texto, ativo) {
  const [n, setN] = useState(ativo ? 0 : texto.length)

  useEffect(() => {
    if (!ativo) { setN(texto.length); return }
    setN(0)
    const id = setInterval(() => setN((x) => (x >= texto.length ? (clearInterval(id), x) : x + 1)), 70)
    return () => clearInterval(id)
  }, [texto, ativo])

  return texto.slice(0, n)
}

// ---------- ilustrações (uma por passo) ----------

function IlBemvindo() {
  return (
    <div className="tut-il tut-il-bemvindo">
      <div className="tut-roseta"><Guilhoche w={300} h={300} cx={0.5} cy={0.5} raio={0.48} meet /></div>
      <MarcaCedula tamanho={104} />
    </div>
  )
}

function IlLancar({ movimento }) {
  const modelo = "mercado 85 #casa"
  const [texto, setTexto] = useState("")
  const [mexeu, setMexeu] = useState(false)
  const digitado = useDigitando(modelo, movimento && !mexeu)
  const valor = mexeu ? texto : digitado
  const r = demoRapido(valor)

  const exemplos = ["mercado 85 #casa", "+ salário 3000", "uber 22,50"]

  return (
    <div className="tut-il tut-il-lancar">
      <label className="tut-campo">
        <span className="tut-dica">Escreva aqui, vale testar</span>
        <input
          value={valor}
          onChange={(e) => { setMexeu(true); setTexto(e.target.value) }}
          onFocus={() => { if (!mexeu) { setMexeu(true); setTexto(valor) } }}
          placeholder="ex.: padaria 12,50"
          aria-label="Frase de exemplo"
          maxLength={60}
        />
      </label>

      <div className="tut-exemplos">
        {exemplos.map((e) => (
          <button key={e} type="button" onClick={() => { setMexeu(true); setTexto(e) }}>{e}</button>
        ))}
      </div>

      <div className={r.ok ? "tut-leitura ok" : "tut-leitura"} aria-live="polite">
        {r.ok ? (
          <>
            <span className={`tut-ficha ${r.tipo}`}>{r.tipo === "entrada" ? "Entrada" : "Saída"}</span>
            <strong className="tut-valor">{brl(r.valor)}</strong>
            <span className="tut-ficha neutra">{r.categoria}</span>
            {r.etiquetas.map((t) => <span key={t} className="tut-ficha neutra">#{t}</span>)}
          </>
        ) : (
          <span className="tut-vazio">{r.motivo === "sem-valor" ? "Falta o valor: tente 'mercado 85'." : "O app mostra aqui o que entendeu."}</span>
        )}
      </div>
    </div>
  )
}

const PONTOS_LINHA = [40, 46, 38, 52, 49, 63, 58, 70, 66, 78]

function IlInicio({ movimento }) {
  const saldo = useContagem(SALDO_EXEMPLO + 640, movimento)
  const w = 260, h = 70
  const d = PONTOS_LINHA.map((p, i) => `${i ? "L" : "M"}${(i * w) / (PONTOS_LINHA.length - 1)} ${h - (p / 90) * h}`).join(" ")

  return (
    <div className="tut-il tut-il-inicio">
      <div className="tut-nota">
        <Guilhoche w={320} h={170} cx={0.9} cy={0.4} raio={0.7} />
        <span className="tut-nota-rotulo">Saldo do mês (exemplo)</span>
        <strong className="tut-nota-valor">{brl(saldo)}</strong>
        <svg viewBox={`0 0 ${w} ${h}`} className="tut-linha" aria-hidden="true">
          <path d={d} pathLength="1" />
        </svg>
      </div>
      <div className="tut-previsao">
        <span>Previsão para o dia 30</span>
        <strong className="entrada">no azul</strong>
      </div>
    </div>
  )
}

function IlMetas() {
  const [gasto, setGasto] = useState(1300)
  const pct = (gasto / META_EXEMPLO) * 100
  const nivel = nivelMeta(pct)
  const msg = { ok: "Dentro da meta", alerta: "Perto do limite", estourado: "Meta estourada" }[nivel]

  return (
    <div className="tut-il tut-il-metas">
      <div className="tut-linha-info">
        <span>Gasto no mês</span>
        <strong>{brl(gasto)} <small>de {brl(META_EXEMPLO)}</small></strong>
      </div>
      <div className={`tut-barra ${nivel}`} role="img" aria-label={`${Math.round(pct)}% da meta`}>
        <i style={{ width: `${Math.min(100, pct)}%` }} />
        <b style={{ left: "80%" }} />
      </div>
      <p className={`tut-aviso ${nivel}`} aria-live="polite">{msg} · {Math.round(pct)}%</p>
      <label className="tut-controle">
        <span>Arraste para gastar mais ou menos</span>
        <input type="range" min="0" max="2400" step="50" value={gasto} onChange={(e) => setGasto(Number(e.target.value))} />
      </label>
    </div>
  )
}

function IlCaixinhas() {
  const [saldo, setSaldo] = useState(300)
  const cheia = saldo >= CAIXINHA_META
  const pct = (saldo / CAIXINHA_META) * 100

  return (
    <div className="tut-il tut-il-caixinhas">
      <div className={cheia ? "tut-pote cheio" : "tut-pote"} role="img" aria-label={`${Math.round(pct)}% da meta`}>
        <div className="tut-liquido" style={{ height: `${pct}%` }} />
        <span className="tut-pote-pct">{Math.round(pct)}%</span>
      </div>
      <div className="tut-pote-info">
        <span>Viagem (exemplo)</span>
        <strong>{brl(saldo)}</strong>
        <small>{cheia ? "Meta batida! 🎉" : `faltam ${brl(CAIXINHA_META - saldo)}`}</small>
        <div className="tut-botoes-mini">
          <button type="button" onClick={() => setSaldo(guardarNaCaixinha(saldo))} disabled={cheia}>+ R$ 100</button>
          <button type="button" className="sec" onClick={() => setSaldo(300)}>Recomeçar</button>
        </div>
      </div>
    </div>
  )
}

function IlDesejos({ movimento }) {
  const [preco, setPreco] = useState(1100)
  const [achou, setAchou] = useState(!movimento)
  const veredito = vereditoCompra(preco)
  const rotulo = { cabe: "Cabe no mês", aperta: "Aperta o orçamento", estoura: "Passa do saldo" }[veredito]

  useEffect(() => {
    if (!movimento) return
    const id = setTimeout(() => setAchou(true), 1400)
    return () => clearTimeout(id)
  }, [movimento])

  return (
    <div className="tut-il tut-il-desejos">
      <div className="tut-link">
        <span>https://loja.exemplo/fone-bluetooth</span>
        <i className={achou ? "feito" : ""} />
      </div>
      <div className={achou ? "tut-produto pronto" : "tut-produto"}>
        <div className="tut-foto" aria-hidden="true" />
        <div>
          <strong>Fone bluetooth</strong>
          <span>{brl(preco)}</span>
        </div>
        <em className={`tut-selo ${veredito}`} key={veredito}>{rotulo}</em>
      </div>
      <label className="tut-controle">
        <span>Preço do desejo · saldo de exemplo {brl(SALDO_EXEMPLO)}</span>
        <input type="range" min="100" max="2400" step="50" value={preco} onChange={(e) => setPreco(Number(e.target.value))} />
      </label>
    </div>
  )
}

function IlGrupos() {
  const [total, setTotal] = useState(240)
  const [pessoas, setPessoas] = useState(4)
  const partes = useMemo(() => dividirConta(total, pessoas), [total, pessoas])

  return (
    <div className="tut-il tut-il-grupos">
      <div className="tut-linha-info">
        <span>Churrasco (exemplo)</span>
        <strong>{brl(total)}</strong>
      </div>
      <input type="range" min="40" max="800" step="10" value={total} onChange={(e) => setTotal(Number(e.target.value))} aria-label="Valor da despesa" />
      <div className="tut-pessoas">
        <button type="button" onClick={() => setPessoas(Math.max(2, pessoas - 1))} aria-label="Menos uma pessoa">−</button>
        <span>{pessoas} pessoas</span>
        <button type="button" onClick={() => setPessoas(Math.min(8, pessoas + 1))} aria-label="Mais uma pessoa">+</button>
      </div>
      <ul className="tut-fatias">
        {partes.map((p, i) => (
          <li key={i}><i>{String.fromCharCode(65 + i)}</i>{brl(p)}</li>
        ))}
      </ul>
    </div>
  )
}

function IlFuturo() {
  const [anos, setAnos] = useState(10)
  const total = projetarAporte(anos)
  const pontos = useMemo(() => curvaAporte(30), [])
  const maximo = pontos[pontos.length - 1]
  const w = 280, h = 110
  const x = (a) => (a / 30) * w
  const y = (v) => h - (v / maximo) * (h - 8) - 2
  const d = pontos.map((v, a) => `${a ? "L" : "M"}${x(a).toFixed(1)} ${y(v).toFixed(1)}`).join(" ")
  const simples = APORTE_EXEMPLO * anos * 12

  return (
    <div className="tut-il tut-il-futuro">
      <div className="tut-linha-info">
        <span>{brl(APORTE_EXEMPLO)} por mês, {anos} {anos === 1 ? "ano" : "anos"}</span>
        <strong>{brl(total)}</strong>
      </div>
      <svg viewBox={`0 0 ${w} ${h}`} className="tut-curva" aria-hidden="true">
        <path className="tut-curva-linha" d={d} pathLength="1" />
        <line x1={x(anos)} x2={x(anos)} y1="0" y2={h} />
        <circle cx={x(anos)} cy={y(total)} r="5" />
      </svg>
      <p className="tut-nota-pequena">Só guardando, seriam {brl(simples)}. O resto é rendimento (exemplo a 0,8% ao mês).</p>
      <input type="range" min="1" max="30" step="1" value={anos} onChange={(e) => setAnos(Number(e.target.value))} aria-label="Anos" />
    </div>
  )
}

function IlSeguranca() {
  const [oculto, setOculto] = useState(false)

  return (
    <div className="tut-il tut-il-seguranca">
      <div className="tut-linha-info">
        <span>Saldo (exemplo)</span>
        <button type="button" className="tut-olho" onClick={() => setOculto(!oculto)} aria-pressed={oculto}>
          {oculto ? "Mostrar valores" : "Ocultar valores"}
        </button>
      </div>
      <strong className={oculto ? "tut-saldo oculto" : "tut-saldo"}>{oculto ? "R$ •••••" : brl(2440)}</strong>
      <div className="tut-exemplos fixo">
        <span>PIN</span><span>Biometria</span><span>Bloqueio automático</span><span>Backup</span>
      </div>
      <p className="tut-nota-pequena">Atalhos: <kbd>P</kbd> esconde valores, <kbd>N</kbd> lança, <kbd>?</kbd> lista todos.</p>
    </div>
  )
}

const ILUSTRACOES = {
  bemvindo: IlBemvindo, lancar: IlLancar, inicio: IlInicio, metas: IlMetas, caixinhas: IlCaixinhas,
  desejos: IlDesejos, grupos: IlGrupos, futuro: IlFuturo, seguranca: IlSeguranca
}

// ---------- janela do tutorial ----------

function Tutorial({ onFechar, onIrPara, movimento = true }) {
  const [i, setI] = useState(0)
  const [sentido, setSentido] = useState(1)
  const botao = useRef(null)
  const passo = PASSOS[limitarPasso(i)]
  const Ilustracao = ILUSTRACOES[passo.id]
  const ultimo = i === TOTAL_PASSOS - 1

  const ir = useCallback((n) => {
    setI((atual) => {
      const novo = limitarPasso(n)
      setSentido(novo >= atual ? 1 : -1)
      return novo
    })
  }, [])

  useEffect(() => {
    botao.current?.focus()
  }, [])

  useEffect(() => {
    function aoTeclar(e) {
      if (e.target?.tagName === "INPUT" && e.key !== "Escape") return
      if (e.key === "Escape") onFechar("adiado")
      else if (e.key === "ArrowRight") ir(i + 1)
      else if (e.key === "ArrowLeft") ir(i - 1)
    }
    window.addEventListener("keydown", aoTeclar)
    return () => window.removeEventListener("keydown", aoTeclar)
  }, [i, ir, onFechar])

  function avancar() {
    if (ultimo) onFechar("visto")
    else ir(i + 1)
  }

  return (
    <div className="tut-fundo" onClick={() => onFechar("adiado")}>
      <div className="tut-janela" role="dialog" aria-modal="true" aria-labelledby="tut-titulo" onClick={(e) => e.stopPropagation()}>
        <div className="tut-palco" data-sentido={sentido}>
          <Guilhoche w={600} h={520} cx={0.1} cy={0.9} raio={0.6} />
          <div className="tut-il-caixa" key={passo.id}>
            <Ilustracao movimento={movimento} />
          </div>
        </div>

        <div className="tut-texto">
          <ol className="tut-progresso" aria-label="Passos">
            {PASSOS.map((p, n) => (
              <li key={p.id}>
                <button
                  type="button"
                  className={n === i ? "atual" : n < i ? "feito" : ""}
                  onClick={() => ir(n)}
                  aria-label={`Passo ${n + 1}: ${p.titulo}`}
                  aria-current={n === i ? "step" : undefined}
                />
              </li>
            ))}
          </ol>

          <div className="tut-corpo" key={passo.id} data-sentido={sentido}>
            <p className="tut-contagem">Passo {i + 1} de {TOTAL_PASSOS}</p>
            <h2 id="tut-titulo">{passo.titulo}</h2>
            <p>{passo.texto}</p>
            <ul>
              {passo.pontos.map((p) => <li key={p}>{p}</li>)}
            </ul>
            {passo.aba && (
              <button type="button" className="tut-ir" onClick={() => { onFechar("visto"); onIrPara(passo.aba) }}>
                {passo.rotuloAba}
              </button>
            )}
          </div>

          <div className="tut-rodape">
            <button type="button" className="tut-pular" onClick={() => onFechar("adiado")}>Pular tutorial</button>
            <div>
              <button type="button" className="tut-sec" onClick={() => ir(i - 1)} disabled={i === 0}>Voltar</button>
              <button ref={botao} type="button" className="tut-prim" onClick={avancar}>
                {ultimo ? "Começar a usar" : "Próximo"}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default Tutorial
