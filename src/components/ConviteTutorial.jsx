// Cartão que pergunta, uma vez, se a pessoa quer ver o tour. Nada começa sozinho.
function ConviteTutorial({ onFazer, onDispensar }) {
  return (
    <aside className="tut-convite" role="dialog" aria-labelledby="tut-conv-titulo">
      <div className="tut-convite-icone" aria-hidden="true">R$</div>
      <div>
        <h3 id="tut-conv-titulo">Quer um tour de 2 minutos?</h3>
        <p>Mostra como lançar, guardar e planejar, com exemplos para mexer. Você pode rever depois em Perfil.</p>
        <div className="tut-convite-botoes">
          <button type="button" className="tut-prim" onClick={onFazer}>Fazer o tour</button>
          <button type="button" className="tut-sec" onClick={onDispensar}>Agora não</button>
        </div>
      </div>
    </aside>
  )
}

export default ConviteTutorial
