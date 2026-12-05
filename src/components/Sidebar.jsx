import Icone from "./Icone"
import { useEffect, useRef, useState } from "react"
import {
  ALTURA_ITEM_RODA,
  ESTILO_MENU_PADRAO,
  ITENS_NA_RODA,
  dividirBarra,
  posicaoRoda,
  posicoesMenu,
  prenderRoda
} from "../utils/menu"

// Telas que ficam presas embaixo da coluna no computador (além do Adicionar e do Perfil)
const FIXOS = ["avisos"]

// Ícone de uma opção: o desenho (ou a foto/iniciais do Perfil) e o selo de não lidos
function IconeItem({ item }) {
  return (
    <span className="sidebar-icone">
      {item.avatar ? (
        <span className="sidebar-avatar" aria-hidden="true">
          {item.avatar.foto ? (
            <img src={item.avatar.foto} alt="" referrerPolicy="no-referrer" />
          ) : (
            item.avatar.iniciais
          )}
        </span>
      ) : (
        <Icone nome={item.icone} tamanho={22} traco={1.6} />
      )}

      {item.selo > 0 && (
        <span className="sidebar-selo" aria-label={`${item.selo} não lidos`}>
          {item.selo > 9 ? "9+" : item.selo}
        </span>
      )}
    </span>
  )
}

// Menu lateral. Muda conforme a tela:
//  - computador largo: menu expandido (ícone ao lado do nome);
//  - computador/tablet: coluna estreita (nome embaixo do ícone);
//  - janela baixa: tudo encolhe, e o que não couber rola, com o Perfil sempre visível;
//  - celular: botão que mostra a tela atual e abre as opções para cima, em dois estilos
//    à escolha da pessoa (estilo): "curva" (fila em arco) ou "folha" (painel em grade); ao rolar a
//    página para baixo o botão encolhe (só o ícone) e ao rolar para cima volta a mostrar o nome.
//    No estilo "barra" o botão não existe: uma barra fixa embaixo mostra as telas principais.
// Cada item pode ter: grupo (itens do mesmo grupo ficam juntos), destaque (botão
// principal), rodape (fixo embaixo) e avatar (foto ou iniciais no lugar do ícone).
function Sidebar({ abas, aba, onMudar, estilo = ESTILO_MENU_PADRAO }) {

  const [aberto, setAberto] = useState(false)
  const [compacto, setCompacto] = useState(false)
  const [maisAberto, setMaisAberto] = useState(false)
  const botao = useRef(null)
  const lista = useRef(null)
  const [maisAbaixo, setMaisAbaixo] = useState(false)

  // Estilo "curva": as opções formam uma roda; só algumas aparecem e o resto entra ao rolar
  const [pos, setPos] = useState(0)
  const [arrastando, setArrastando] = useState(false)
  const [naRoda, setNaRoda] = useState(ITENS_NA_RODA)
  const toque = useRef({ ativo: false, y: 0, pos: 0, moveu: false, t: 0, v: 0, ultimoY: 0, ultimoT: 0 })
  const ultimaRoda = useRef(0)

  // A roda só existe no celular; no computador o menu é a coluna de sempre
  const [celular, setCelular] = useState(() => window.matchMedia("(max-width: 700px)").matches)

  useEffect(() => {
    const m = window.matchMedia("(max-width: 700px)")
    const mudou = () => setCelular(m.matches)

    m.addEventListener("change", mudou)
    return () => m.removeEventListener("change", mudou)
  }, [])

  // No computador, a lista pode rolar (janela baixa): avisa quando ainda há abas embaixo
  useEffect(() => {
    const el = lista.current

    if (!el) {
      return undefined
    }

    function medir() {
      setMaisAbaixo(el.scrollHeight - el.clientHeight - el.scrollTop > 8)
    }

    medir()
    el.addEventListener("scroll", medir, { passive: true })
    window.addEventListener("resize", medir)

    return () => {
      el.removeEventListener("scroll", medir)
      window.removeEventListener("resize", medir)
    }
  }, [estilo, abas.length])

  const abaAtual = abas.find((item) => item.id === aba) ?? abas[0]
  const posicoes = posicoesMenu(abas)
  const ordemRoda = [...abas.filter((a) => !a.destaque), ...abas.filter((a) => a.destaque)]
  const roda = estilo === "curva"
  const totalSelos = abas.reduce((soma, item) => soma + (item.selo || 0), 0)

  // Esc fecha o menu (ou o "Mais" da barra) e devolve o foco ao botão
  useEffect(() => {
    if (!aberto && !maisAberto) {
      return undefined
    }

    function tecla(evento) {
      if (evento.key === "Escape") {
        setAberto(false)
        setMaisAberto(false)
        botao.current?.focus()
      }
    }

    document.addEventListener("keydown", tecla)
    return () => document.removeEventListener("keydown", tecla)
  }, [aberto, maisAberto])

  // Encolhe ao rolar para baixo, volta ao rolar para cima ou no topo
  useEffect(() => {
    let anterior = window.scrollY
    let acumulado = 0

    function rolou() {
      const atual = window.scrollY
      const delta = atual - anterior
      anterior = atual

      if (atual < 40) {
        acumulado = 0
        setCompacto(false)
        return
      }

      // soma o movimento na mesma direção; só muda depois de uns 24px (evita tremida)
      acumulado = Math.sign(delta) === Math.sign(acumulado) ? acumulado + delta : delta

      if (acumulado > 24) {
        setCompacto(true)
      } else if (acumulado < -24) {
        setCompacto(false)
      }
    }

    window.addEventListener("scroll", rolou, { passive: true })
    return () => window.removeEventListener("scroll", rolou)
  }, [])

  // Abrindo, a roda já para na tela atual (ou o mais perto dela que a roda permite)
  function abrirOuFechar() {
    if (!aberto && roda) {
      const cabem = Math.max(3, Math.min(ITENS_NA_RODA, Math.floor((window.innerHeight - 150) / ALTURA_ITEM_RODA)))
      const atual = Math.max(0, ordemRoda.findIndex((a) => a.id === aba))

      setNaRoda(cabem)
      setPos(prenderRoda(atual, ordemRoda.length, cabem))
    }

    setAberto(!aberto)
  }

  function girar(novo) {
    setPos(prenderRoda(novo, ordemRoda.length, naRoda))
  }

  function tocou(e) {
    if (!celular) return

    if (e.pointerType === "mouse" && e.button !== 0) return

    toque.current = { ativo: true, y: e.clientY, pos, moveu: false, v: 0, ultimoY: e.clientY, ultimoT: e.timeStamp }
  }

  function moveu(e) {
    const t = toque.current

    if (!t.ativo) return

    const dy = e.clientY - t.y

    if (!t.moveu && Math.abs(dy) > 6) {
      t.moveu = true
      setArrastando(true)
      e.currentTarget.setPointerCapture?.(e.pointerId)
    }

    if (t.moveu) {
      // arrastar para cima faz a roda subir (o número da posição aumenta)
      girar(t.pos - dy / ALTURA_ITEM_RODA)

      const dt = e.timeStamp - t.ultimoT

      if (dt > 0) t.v = (-(e.clientY - t.ultimoY) / ALTURA_ITEM_RODA) / dt
      t.ultimoY = e.clientY
      t.ultimoT = e.timeStamp
    }
  }

  function soltou() {
    const t = toque.current

    if (!t.ativo) return

    t.ativo = false

    if (t.moveu) {
      // segue um pouco pela velocidade e assenta numa opção
      setPos((atual) => prenderRoda(Math.round(atual + t.v * 220), ordemRoda.length, naRoda))
      setArrastando(false)
    }
  }

  // Roda do mouse / touchpad (testes no computador): um passo por vez
  function rolouRoda(e) {
    if (!celular) return

    const agora = Date.now()

    if (agora - ultimaRoda.current < 120) return

    ultimaRoda.current = agora
    setPos((atual) => prenderRoda(Math.round(atual) + Math.sign(e.deltaY), ordemRoda.length, naRoda))
  }

  function tecla(e) {
    if (celular && (e.key === "ArrowUp" || e.key === "ArrowDown")) {
      e.preventDefault()
      setPos((atual) => prenderRoda(Math.round(atual) + (e.key === "ArrowDown" ? 1 : -1), ordemRoda.length, naRoda))
    }
  }

  function classes(item, i) {
    const lista = ["sidebar-item"]

    if (aba === item.id) lista.push("ativo")
    if (item.destaque) lista.push("destaque")
    if (item.rodape) lista.push("rodape")
    if (i > 0 && !item.rodape && !item.destaque && abas[i - 1].grupo !== item.grupo) lista.push("inicio-grupo")

    return lista.join(" ")
  }

  const barra = estilo === "barra" ? dividirBarra(abas) : null
  const naMais = barra ? barra.mais.some((item) => item.id === aba) : false
  const seloMais = barra ? barra.mais.reduce((soma, item) => soma + (item.selo || 0), 0) : 0

  function ir(id) {
    onMudar(id)
    setAberto(false)
    setMaisAberto(false)
  }

  function itemBarra(item) {
    return (
      <button
        key={item.id}
        type="button"
        className={aba === item.id ? "barra-item on" : "barra-item"}
        onClick={() => ir(item.id)}
        aria-current={aba === item.id ? "page" : undefined}
      >
        <IconeItem item={item} />
        <span>{item.nome}</span>
      </button>
    )
  }

  return (
    <>
    <aside className={["sidebar", `estilo-${estilo}`, aberto && "aberto", compacto && "compacto"].filter(Boolean).join(" ")}>

      <div className="rail-marca" aria-hidden="true"><span>R$</span></div>

      <div
        className="menu-fundo"
        onClick={() => setAberto(false)}
      />

      <button
        ref={botao}
        className="menu-toggle"
        onClick={() => abrirOuFechar()}
        aria-expanded={aberto}
        aria-label={aberto ? "Fechar menu" : `Abrir menu. Você está em ${abaAtual.nome}`}
      >
        <span className="sidebar-icone" key={aberto && estilo === "curva" ? "x" : aba}>
          <Icone nome={aberto && estilo === "curva" ? "fechar" : abaAtual.icone} tamanho={22} traco={1.6} />
        </span>
        {totalSelos > 0 && !aberto && <span className="menu-ponto" aria-label="Há avisos novos" />}
        <span className="menu-nome" aria-hidden="true">{abaAtual.nome}</span>
        <span className="menu-seta"><Icone nome="chevronBaixo" tamanho={16} /></span>
      </button>

      <nav className="menu-lista" aria-label="Menu principal">
        {roda ? (
          <div
            ref={lista}
            className={arrastando ? "menu-lista-interno roda arrastando" : "menu-lista-interno roda"}
            style={{ "--roda-h": `${naRoda * ALTURA_ITEM_RODA}px` }}
            onPointerDown={tocou}
            onPointerMove={moveu}
            onPointerUp={soltou}
            onPointerCancel={soltou}
            onWheel={rolouRoda}
            onKeyDown={tecla}
            onClickCapture={(e) => {
              // um arrasto não vale como toque numa opção
              if (toque.current.moveu) {
                e.preventDefault()
                e.stopPropagation()
                toque.current.moveu = false
              }
            }}
          >
            {(() => {
              const itemRoda = (item, i) => {
                const p = posicaoRoda(i, pos, naRoda)
                const dentro = !celular || (aberto && p.clicavel)

                return (
                  <button
                    key={item.id}
                    className={classes(item, abas.indexOf(item))}
                    onClick={() => {
                      onMudar(item.id)
                      setAberto(false)
                    }}
                    aria-current={aba === item.id ? "page" : undefined}
                    aria-hidden={dentro ? undefined : true}
                    tabIndex={dentro ? 0 : -1}
                    title={item.nome}
                    style={{
                      "--y": `${p.y}px`,
                      "--dx": `${p.dx}px`,
                      "--s": p.escala,
                      "--o": p.opacidade,
                      ...(dentro ? {} : { pointerEvents: "none" })
                    }}
                  >
                    <IconeItem item={item} />
                    <span className="sidebar-nome">{item.nome}</span>
                  </button>
                )
              }

              const ehFixo = (item) => FIXOS.includes(item.id) || item.destaque || item.rodape
              const fixosRoda = abas.filter(ehFixo)

              return (
                <>
                  {ordemRoda.map((item, i) => (ehFixo(item) ? null : itemRoda(item, i)))}

                  {/* No computador: Avisos, Adicionar e Perfil presos embaixo (no celular o bloco some da estrutura) */}
                  <div className={maisAbaixo ? "menu-fixos rola" : "menu-fixos"}>
                    {maisAbaixo && (
                      <button
                        type="button"
                        className="menu-rolar"
                        aria-label="Ver mais telas"
                        onClick={() => lista.current?.scrollBy({ top: 160, behavior: "smooth" })}
                      >
                        <Icone nome="chevronBaixo" tamanho={16} traco={2.2} />
                      </button>
                    )}

                    {fixosRoda.map((item) => itemRoda(item, ordemRoda.indexOf(item)))}
                  </div>
                </>
              )
            })()}
          </div>
        ) : (
        <div className="menu-lista-interno" ref={lista}>
          {abas.map((item, i) => {
            const botaoItem = (
              <button
                key={item.id}
                className={classes(item, i)}
                onClick={() => {
                  onMudar(item.id)
                  setAberto(false)
                }}
                aria-current={aba === item.id ? "page" : undefined}
                title={item.nome}
                style={{ "--dx": `${posicoes[item.id].dx}px` }}
              >
                <IconeItem item={item} />
                <span className="sidebar-nome">{item.nome}</span>
              </button>
            )

            return FIXOS.includes(item.id) || item.destaque || item.rodape ? null : botaoItem
          })}

          {/* No computador este bloco fica preso embaixo: Avisos, Adicionar e Perfil sempre à vista */}
          <div className={maisAbaixo ? "menu-fixos rola" : "menu-fixos"}>
            {maisAbaixo && (
              <button
                type="button"
                className="menu-rolar"
                aria-label="Ver mais telas"
                onClick={() => lista.current?.scrollBy({ top: 160, behavior: "smooth" })}
              >
                <Icone nome="chevronBaixo" tamanho={16} traco={2.2} />
              </button>
            )}

            {abas.map((item, i) =>
              FIXOS.includes(item.id) || item.destaque || item.rodape ? (
                <button
                  key={item.id}
                  className={classes(item, i)}
                  onClick={() => {
                    onMudar(item.id)
                    setAberto(false)
                  }}
                  aria-current={aba === item.id ? "page" : undefined}
                  title={item.nome}
                  style={{ "--dx": `${posicoes[item.id].dx}px` }}
                >
                  <IconeItem item={item} />
                  <span className="sidebar-nome">{item.nome}</span>
                </button>
              ) : null
            )}
          </div>
        </div>
        )}
      </nav>

    </aside>

    {/* Estilo "barra": só aparece no celular (o CSS esconde no computador) */}
    {barra && (
      <div className={maisAberto ? "barra-inferior mais-aberto" : "barra-inferior"}>
        <div className="barra-fundo" onClick={() => setMaisAberto(false)} />

        <nav className="barra-mais-painel" aria-label="Mais telas" aria-hidden={!maisAberto}>
          {barra.mais.map((item) => (
            <button
              key={item.id}
              type="button"
              className={aba === item.id ? "barra-item on" : "barra-item"}
              onClick={() => ir(item.id)}
              aria-current={aba === item.id ? "page" : undefined}
              tabIndex={maisAberto ? 0 : -1}
            >
              <IconeItem item={item} />
              <span>{item.nome}</span>
            </button>
          ))}
        </nav>

        <nav className="barra-trilho" aria-label="Menu principal">
          {barra.esquerda.map(itemBarra)}

          {barra.centro && (
            <button
              type="button"
              className={aba === barra.centro.id ? "barra-add on" : "barra-add"}
              onClick={() => ir(barra.centro.id)}
              aria-current={aba === barra.centro.id ? "page" : undefined}
              aria-label={barra.centro.nome}
            >
              <Icone nome={barra.centro.icone} tamanho={28} traco={1.8} />
            </button>
          )}

          {barra.direita.map(itemBarra)}

          <button
            ref={botao}
            type="button"
            className={naMais || maisAberto ? "barra-item on" : "barra-item"}
            onClick={() => setMaisAberto(!maisAberto)}
            aria-expanded={maisAberto}
            aria-label="Mais telas"
          >
            <span className="sidebar-icone">
              <Icone nome={maisAberto ? "fechar" : "pontos"} tamanho={22} traco={1.6} />
              {seloMais > 0 && !maisAberto && <span className="barra-ponto" aria-label="Há avisos novos" />}
            </span>
            <span>Mais</span>
          </button>
        </nav>
      </div>
    )}
    </>
  )
}

export default Sidebar
