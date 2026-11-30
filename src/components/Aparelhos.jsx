import { useState } from "react"
import { ultimoAcessoTexto } from "../utils/aparelhos"

// Lista de aparelhos onde a conta foi usada, com saída remota.
function Aparelhos({ aparelhos, meuId, onSair, onSairDosOutros, onRemover }) {
  const [agora] = useState(() => Date.now())
  const outros = aparelhos.filter((a) => a.id !== meuId)
  const aguardando = (a) => Number.isFinite(a.sairEm) && a.sairEm > a.ultimo

  return (
    <section className="copias" aria-labelledby="aparelhos-titulo">
      <div className="copias-topo">
        <div>
          <h3 id="aparelhos-titulo">Aparelhos conectados</h3>
          <p>
            Onde sua conta foi usada. Ao pedir para sair, o outro aparelho encerra
            a sessão assim que o app for aberto lá (ou na hora, se já estiver aberto).
          </p>
        </div>

        {outros.length > 0 && (
          <button className="btn-exportar" onClick={onSairDosOutros}>
            Sair dos outros
          </button>
        )}
      </div>

      {aparelhos.length === 0 && <p className="copias-vazio">Carregando…</p>}

      {aparelhos.length > 0 && (
        <ul className="copias-lista">
          {aparelhos.map((a) => (
            <li key={a.id}>
              <div>
                <strong>{a.nome}{a.id === meuId ? " (este aparelho)" : ""}</strong>
                <span>
                  {a.id === meuId ? "Em uso agora" : `Último acesso ${ultimoAcessoTexto(a.ultimo, agora)}`}
                  {aguardando(a) ? " · saída pedida" : ""}
                </span>
              </div>

              {a.id !== meuId && (
                <div className="aparelho-acoes">
                  {!aguardando(a) && (
                    <button className="btn-exportar" onClick={() => onSair(a.id)}>Sair</button>
                  )}
                  <button className="btn-exportar" onClick={() => onRemover(a.id)}>Remover</button>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}

      <p className="copias-aviso">
        Perdeu um aparelho? Peça para sair e também troque a senha (em Perfil, na parte de Segurança).
        Este recurso não derruba a sessão no servidor.
      </p>
    </section>
  )
}

export default Aparelhos
