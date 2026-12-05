import { useRef, useState } from "react"
import Backup from "./Backup"
import Icone from "./Icone"
import ConfirmarAcao from "./ConfirmarAcao"
import BloqueioConfig from "./BloqueioConfig"
import {
  LIMITE_NOME_PERFIL,
  PALAVRA_EXCLUIR,
  confirmouExclusao,
  iniciais,
  membroDesde,
  nomeDoProvedor,
  resumoDaConta,
  usaSenha
} from "../utils/perfil"
import { brl } from "../utils/formatar"
import { ESTILOS_MENU } from "../utils/menu"

function Interruptor({ ligado, onAlternar, titulo, texto }) {
  return (
    <label className="perfil-pref">
      <span>
        <strong>{titulo}</strong>
        <small>{texto}</small>
      </span>

      <input type="checkbox" role="switch" className="perfil-switch" checked={ligado} onChange={onAlternar} />
    </label>
  )
}

// Miniatura de cada estilo do menu do celular
function MiniMenu({ id }) {
  if (id === "barra") {
    return (
      <svg viewBox="0 0 64 48" aria-hidden="true" className="mini-menu">
        <rect x="4" y="30" width="56" height="14" rx="7" className="mm-painel" />
        {[14, 24, 42, 52].map((x) => <circle key={x} cx={x} cy="37" r="2.6" className="mm-ponto" />)}
        <circle cx="33" cy="31" r="6.5" className="mm-botao" />
        <rect x="14" y="6" width="36" height="14" rx="5" className="mm-painel" />
      </svg>
    )
  }

  if (id === "folha") {
    return (
      <svg viewBox="0 0 64 48" aria-hidden="true" className="mini-menu">
        <rect x="6" y="4" width="52" height="30" rx="7" className="mm-painel" />
        {[0, 1, 2].map((l) => [0, 1, 2].map((c) => (
          <circle key={`${l}${c}`} cx={18 + c * 14} cy={13 + l * 8} r="3" className={l === 2 && c === 2 ? "mm-forte" : "mm-ponto"} />
        )))}
        <rect x="6" y="38" width="24" height="7" rx="3.5" className="mm-botao" />
      </svg>
    )
  }

  return (
    <svg viewBox="0 0 64 48" aria-hidden="true" className="mini-menu">
      {[[10, 6], [15, 14], [19, 22], [16, 30]].map(([x, y]) => (
        <g key={y}>
          <circle cx={x + 3} cy={y + 3} r="3.2" className="mm-ponto" />
          <rect x={x + 9} y={y} width="20" height="6" rx="3" className="mm-painel" />
        </g>
      ))}
      <circle cx="10" cy="41" r="5" className="mm-botao" />
    </svg>
  )
}

// Perfil: dados da conta, preferências deste aparelho, backup e segurança.
function Perfil({
  usuario, versao, dados, foto, onTrocarFoto, onRemoverFoto,
  modoEscuro, onModoEscuro, iniciarPrivado, onIniciarPrivado, modoLeve, onModoLeve, estiloMenu, onEstiloMenu, bloqueio, onAviso,
  onSalvarNome, onEnviarRedefinicao, onSair, onExcluirConta,
  onExportarBackup, onImportarBackup, copias, aparelhos, instalar,
  convidado = false, onCriarConta, onApagarConvidado,
  boasVindas = true, onBoasVindas, onVerTutorial
}) {

  const inputFoto = useRef(null)
  const [nome, setNome] = useState(usuario.displayName || "")
  const [mensagem, setMensagem] = useState(null)
  const [excluindo, setExcluindo] = useState(false)
  const [palavra, setPalavra] = useState("")
  const [senha, setSenha] = useState("")
  const [erroExclusao, setErroExclusao] = useState("")
  const [apagando, setApagando] = useState(false)
  const [apagandoConvidado, setApagandoConvidado] = useState(false)

  const imagem = foto || usuario.photoURL
  const porSenha = usaSenha(usuario.providerData)
  const resumo = resumoDaConta(dados)
  const desde = membroDesde(usuario.metadata?.creationTime)

  async function salvarNome(evento) {
    evento.preventDefault()

    const erro = await onSalvarNome(nome)
    setMensagem(erro ? { tipo: "erro", texto: erro } : { tipo: "ok", texto: "Nome atualizado." })
  }

  async function enviarRedefinicao() {
    const erro = await onEnviarRedefinicao()

    setMensagem(
      erro
        ? { tipo: "erro", texto: erro }
        : { tipo: "ok", texto: `Enviamos um e-mail para ${usuario.email} com o link para trocar a senha.` }
    )
  }

  function abrirExclusao() {
    setPalavra("")
    setSenha("")
    setErroExclusao("")
    setExcluindo(true)
  }

  async function confirmarExclusao() {
    if (apagando) {
      return
    }

    if (!confirmouExclusao(palavra)) {
      setErroExclusao(`Digite ${PALAVRA_EXCLUIR} para confirmar.`)
      return
    }

    setApagando(true)
    setErroExclusao("")

    const erro = await onExcluirConta(senha)

    // Se deu certo a página recarrega; só chegamos aqui em caso de erro
    setApagando(false)

    if (erro) {
      setErroExclusao(erro)
    }
  }

  return (
    <section className="perfil">

      <h2 className="titulo-secao">Perfil</h2>

      <div className="perfil-hero">
        <div className="perfil-foto-area">
          <button
            type="button"
            className="perfil-foto-botao"
            onClick={() => inputFoto.current?.click()}
            aria-label="Alterar foto de perfil"
            title="Alterar foto"
          >
            {imagem ? (
              <img className="perfil-foto" src={imagem} alt="" referrerPolicy="no-referrer" />
            ) : (
              <span className="perfil-foto perfil-iniciais" aria-hidden="true">
                {iniciais(usuario.displayName, usuario.email)}
              </span>
            )}

            <span className="perfil-foto-camera" aria-hidden="true"><Icone nome="camera" tamanho={16} /></span>
          </button>

          <input
            ref={inputFoto}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            hidden
            onChange={(e) => {
              const arquivo = e.target.files?.[0]
              e.target.value = ""

              if (arquivo) {
                onTrocarFoto(arquivo)
              }
            }}
          />
        </div>

        <div className="perfil-quem">
          <strong>{usuario.displayName || "Sem nome"}</strong>
          <small>{convidado ? "Sem conta" : usuario.email}</small>
          <span className="perfil-chip">
            {convidado ? "Modo convidado · dados só neste aparelho" : nomeDoProvedor(usuario.providerData)}
            {!convidado && desde && ` · membro desde ${desde}`}
          </span>

          <span className="perfil-foto-acoes">
            <button type="button" onClick={() => inputFoto.current?.click()}>
              {foto ? "Trocar foto" : "Adicionar foto"}
            </button>

            {foto && <button type="button" onClick={onRemoverFoto}>Remover</button>}
          </span>
        </div>
      </div>

      {convidado && (
        <div className="perfil-bloco convidado-bloco">
          <h3>Modo convidado</h3>

          <p className="perfil-nota">
            Você está usando o app sem conta, então seus dados ficam só neste aparelho. Se limpar os dados do navegador ou trocar de aparelho, eles se perdem.
            Crie uma conta quando quiser: tudo o que você lançou vai junto.
          </p>

          <div className="perfil-acoes">
            <button type="button" className="instalar-botao" onClick={onCriarConta}>
              Criar conta e levar meus dados
            </button>
          </div>
        </div>
      )}

      {!convidado && <form className="perfil-bloco" onSubmit={salvarNome}>
        <h3>Nome de exibição</h3>

        <div className="perfil-linha">
          <input
            type="text"
            value={nome}
            maxLength={LIMITE_NOME_PERFIL}
            aria-label="Nome de exibição"
            onChange={(e) => { setNome(e.target.value.slice(0, LIMITE_NOME_PERFIL)); setMensagem(null) }}
          />

          <button type="submit" className="btn-salvar">Salvar</button>
        </div>
      </form>}

      {mensagem && (
        <p className={mensagem.tipo === "erro" ? "gc-erro" : "perfil-ok"} role={mensagem.tipo === "erro" ? "alert" : "status"}>
          {mensagem.texto}
        </p>
      )}

      {instalar}

      <div className="perfil-bloco">
        <h3>Preferências</h3>
        <p className="perfil-nota">Valem só para este aparelho.</p>

        <Interruptor
          ligado={modoEscuro}
          onAlternar={onModoEscuro}
          titulo="Modo escuro"
          texto="Tema escuro em todo o app."
        />

        <Interruptor
          ligado={modoLeve}
          onAlternar={onModoLeve}
          titulo="Modo leve"
          texto="Desliga animações e efeitos. Ajuda em aparelhos mais fracos e em quem se incomoda com movimento."
        />

        <Interruptor
          ligado={boasVindas}
          onAlternar={onBoasVindas}
          titulo="Tela de boas-vindas"
          texto="Ao abrir o app já conectado, mostra um Bem-vindo de volta com os botões Entrar e Sair da conta."
        />

        {onVerTutorial && (
          <button type="button" className="perfil-tour" onClick={onVerTutorial}>Ver o tutorial do app</button>
        )}

        <fieldset className="perfil-estilos">
          <legend>
            <strong>Menu no celular</strong>
            <small>Como o botão do menu abre as telas. Não muda nada no computador.</small>
          </legend>

          <div className="perfil-estilos-lista">
            {ESTILOS_MENU.map((e) => (
              <label key={e.id} className={estiloMenu === e.id ? "perfil-estilo marcado" : "perfil-estilo"}>
                <input
                  type="radio"
                  name="estilo-menu"
                  value={e.id}
                  checked={estiloMenu === e.id}
                  onChange={() => onEstiloMenu(e.id)}
                />
                <MiniMenu id={e.id} />
                <strong>{e.nome}</strong>
                <small>{e.texto}</small>
              </label>
            ))}
          </div>
        </fieldset>

        <Interruptor
          ligado={iniciarPrivado}
          onAlternar={onIniciarPrivado}
          titulo="Começar com valores escondidos"
          texto="Ao abrir o app, os valores aparecem borrados até você tocar no olho."
        />
      </div>

      <div className="perfil-bloco">
        <h3>Resumo da conta</h3>

        <dl className="perfil-resumo">
          <div><dt>Transações</dt><dd>{resumo.transacoes}</dd></div>
          <div><dt>Guardado em caixinhas</dt><dd className="valor-privado">{brl(resumo.guardado)}</dd></div>
          <div><dt>Caixinhas</dt><dd>{resumo.caixinhas}</dd></div>
          <div><dt>Contas</dt><dd>{resumo.contas}</dd></div>
          <div><dt>Cartões</dt><dd>{resumo.cartoes}</dd></div>
          <div><dt>Dívidas em aberto</dt><dd>{resumo.dividasAbertas}</dd></div>
        </dl>
      </div>

      <Backup onExportar={onExportarBackup} onImportar={onImportarBackup} />

      {copias}

      {aparelhos}

      {bloqueio && <BloqueioConfig b={bloqueio} onAviso={onAviso} />}

      <div className="perfil-bloco">
        <h3>Privacidade e termos</h3>

        <p className="perfil-nota">Veja como seus dados são usados, seus direitos e as regras de uso do app.</p>

        <p className="perfil-links-legais">
          <a href="#privacidade">Política de privacidade</a>
          <a href="#termos">Termos de uso</a>
        </p>
      </div>

      <div className="perfil-bloco">
        <h3>Segurança</h3>

        <div className="perfil-acoes">
          {porSenha && (
            <button type="button" className="btn-exportar" onClick={enviarRedefinicao}>
              Trocar senha por e-mail
            </button>
          )}

          {convidado ? (
            <button type="button" className="btn-exportar" onClick={() => setApagandoConvidado(true)}>
              Apagar meus dados e sair
            </button>
          ) : (
            <button type="button" className="btn-exportar" onClick={onSair}>
              Sair da conta
            </button>
          )}
        </div>
      </div>

      {!convidado && <div className="perfil-bloco perigo">
        <h3>Zona de risco</h3>

        <p className="perfil-nota">
          Exclui sua conta e apaga todos os seus dados da nuvem e deste aparelho. Não dá para desfazer.
          Faça um backup antes, se quiser guardar uma cópia.
        </p>

        <button type="button" className="btn-excluir-conta" onClick={abrirExclusao}>
          Excluir minha conta e meus dados
        </button>
      </div>}

      {apagandoConvidado && (
        <ConfirmarAcao
          titulo="Apagar os dados deste aparelho?"
          textoConfirmar="Apagar e sair"
          perigo
          onConfirmar={onApagarConvidado}
          onCancelar={() => setApagandoConvidado(false)}
        >
          Tudo o que você lançou no modo convidado será apagado e não dá para desfazer. Se quiser guardar, crie uma conta ou exporte um backup antes.
        </ConfirmarAcao>
      )}

      <p className="perfil-versao">Controle Financeiro · versão {versao}</p>

      {excluindo && (
        <ConfirmarAcao
          titulo="Excluir conta?"
          textoConfirmar={apagando ? "Excluindo..." : "Excluir tudo"}
          perigo
          onConfirmar={confirmarExclusao}
          onCancelar={() => { if (!apagando) setExcluindo(false) }}
        >
          <p>
            Todas as suas transações, caixinhas, contas, cartões e dívidas serão apagadas
            para sempre, e seu login será removido.
          </p>

          <label className="perfil-confirma">
            Digite <strong>{PALAVRA_EXCLUIR}</strong> para confirmar
            <input
              type="text"
              value={palavra}
              autoComplete="off"
              onChange={(e) => { setPalavra(e.target.value); setErroExclusao("") }}
            />
          </label>

          {porSenha ? (
            <label className="perfil-confirma">
              Sua senha
              <input
                type="password"
                value={senha}
                autoComplete="current-password"
                onChange={(e) => { setSenha(e.target.value); setErroExclusao("") }}
              />
            </label>
          ) : (
            <p className="perfil-nota">Vamos pedir para você confirmar com o Google.</p>
          )}

          {erroExclusao && <p className="gc-erro" role="alert">{erroExclusao}</p>}
        </ConfirmarAcao>
      )}

    </section>
  )
}

export default Perfil
