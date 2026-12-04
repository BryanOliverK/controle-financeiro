// Topo de cada tela: título grande, o que fica à direita (perfil e mês)
// e, acima, uma faixa pequena com as ferramentas (nuvem, olho, tema, sair).
function Header({ titulo, subtitulo, direita, utilidades }) {
    return (
        <header className="header">
            {utilidades && <div className="header-util">{utilidades}</div>}

            <div className="header-linha">
                <div className="header-titulo">
                    <h1>{titulo}</h1>
                    {subtitulo && <p>{subtitulo}</p>}
                </div>

                {direita && <div className="header-direita">{direita}</div>}
            </div>
        </header>
    )
}

export default Header
