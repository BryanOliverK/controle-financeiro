import Icone from "./Icone"
import { useEffect, useRef, useState } from "react"
import { ESTILO_MENU_PADRAO, posicoesMenu } from "../utils/menu"

// Menu lateral. Muda conforme a tela:
//  - computador largo: menu expandido (ícone ao lado do nome);
//  - computador/tablet: coluna estreita (nome embaixo do ícone);
//  - janela baixa: tudo encolhe, e o que não couber rola, com o Perfil sempre visível;
//  - celular: botão que mostra a tela atual e abre as opções para cima, em dois estilos
//    à escolha da pessoa (estilo): "curva" (fila em arco) ou "folha" (painel em grade). Ao rolar a página
//    para baixo ele encolhe (só o ícone); ao rolar para cima, volta a mostrar o nome.
// Cada item pode ter: grupo (itens do mesmo grupo ficam juntos), destaque (botão
// principal), rodape (fixo embaixo) e avatar (foto ou iniciais no lugar do ícone).
function Sidebar({ abas, aba, onMudar, estilo = ESTILO_MENU_PADRAO }) {

  const [aberto, setAberto] = useState(false)
  const [compacto, setCompacto] = useState(false)
  const botao = useRef(null)

  const abaAtual = abas.find((item) => item.id === aba) ?? abas[0]
  const posicoes = posicoesMenu(abas)
  const totalSelos = abas.reduce((soma, item) => soma + (item.selo || 0), 0)

  // Esc fecha o menu e devolve o foco ao botão
  useEffect(() => {
    if (!aberto) {
      return undefined
    }

    function tecla(evento) {
      if (evento.key === "Escape") {
        setAberto(false)
        botao.current?.focus()
      }
    }

    document.addEventListener("keydown", tecla)
    return () => document.removeEventListener("keydown", tecla)
  }, [aberto])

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

  return (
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
              <span className="sidebar-nome">{item.nome}</span>
            </button>
          ))}
        </div>
      </nav>

    </aside>
  )
}

export default Sidebar
