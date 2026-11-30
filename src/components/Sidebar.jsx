import Icone from "./Icone"
import { useEffect, useRef, useState } from "react"
import { ESTILO_MENU_PADRAO, dividirBarra, posicoesMenu } from "../utils/menu"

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

  const abaAtual = abas.find((item) => item.id === aba) ?? abas[0]
  const posicoes = posicoesMenu(abas)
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

      <div
        className="menu-fundo"
        onClick={() => setAberto(false)}
      />

      <button
        ref={botao}
        className="menu-toggle"
        onClick={() => setAberto(!aberto)}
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
        <div className="menu-lista-interno">
          {abas.map((item, i) => (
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
          ))}
        </div>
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
