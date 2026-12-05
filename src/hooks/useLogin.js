import { useEffect, useState } from 'react'
import {
  EmailAuthProvider,
  createUserWithEmailAndPassword,
  deleteUser,
  onAuthStateChanged,
  reauthenticateWithCredential,
  reauthenticateWithPopup,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signInWithRedirect,
  signOut,
  updateProfile
} from 'firebase/auth'
import { collection, deleteDoc, doc, getDoc, getDocs } from 'firebase/firestore'

import { auth, db, provider } from '../firebase'
import { mensagemErroAuth } from '../utils/erroAuth'
import { usaSenha, validarNomePerfil } from '../utils/perfil'
import { planoDeSaida } from '../utils/grupo'

// Chaves do localStorage apagadas ao sair (a cópia local some do aparelho).
// Se um dia surgir um dado novo guardado no aparelho, ele entra aqui também.
// Tira a pessoa de todos os grupos antes de apagar a conta (senão ela some da lista de membros só no nome).
// Cada grupo é tentado separadamente: um que falhe não impede os outros nem a exclusão.
async function sairDosGrupos(uid) {
  let ponteiros = []

  try {
    ponteiros = (await getDocs(collection(db, "usuarios", uid, "grupos"))).docs
  } catch {
    return
  }

  for (const ponteiro of ponteiros) {
    const gid = ponteiro.id

    try {
      const membros = await getDocs(collection(db, "grupos", gid, "membros"))
      const grupo = await getDoc(doc(db, "grupos", gid))
      const plano = planoDeSaida({
        uids: membros.docs.map((m) => m.id),
        uid,
        criador: grupo.exists() ? grupo.data().criador : ""
      })

      if (plano === "excluir") {
        const despesas = await getDocs(collection(db, "grupos", gid, "despesas"))
        await Promise.all(despesas.docs.map((d) => deleteDoc(d.ref)))
      }

      await deleteDoc(doc(db, "grupos", gid, "membros", uid))

      if (plano === "excluir") {
        await deleteDoc(doc(db, "grupos", gid))
      }
    } catch {
      // Grupo já apagado ou sem permissão: segue para o próximo
    }

    try {
      await deleteDoc(ponteiro.ref)
    } catch {
      // O ponteiro some junto na próxima limpeza
    }
  }
}

export const CHAVES_LOCAIS = [
  "transacoes", "caixinhas", "saldo", "entradas", "saidas", "cdi", "pctCdi",
  "orcamentos", "recorrentes", "categoriasExtras", "cartoes", "faturasPagas", "avisosLidos", "dividas", "contas", "transferencias", "foto", "metaGasto", "historico", "aparelhos", "cenarios", "ultimoBackup", "perfilAtivo", "negocio", "desejos",
  "bloqueio", "bloqueioTentativas"
]

// Modo convidado: usa o app sem conta. Os dados ficam só neste aparelho (as mesmas
// chaves do localStorage) e nada vai para a nuvem. Ao criar uma conta, esses dados
// sobem junto (a sincronização trata o que já existe no aparelho como migração).
export const CHAVE_CONVIDADO = "convidado"

export const USUARIO_CONVIDADO = {
  uid: "convidado",
  displayName: "Convidado",
  email: "",
  photoURL: "",
  providerData: [],
  convidado: true
}

function lerConvidado() {
  try {
    return localStorage.getItem(CHAVE_CONVIDADO) === "1"
  } catch {
    return false
  }
}

// Login e logout (Google e e-mail/senha). Não mexe em dados financeiros.
export function useLogin() {
  const [pessoa, setUsuario] = useState(null)
  const [convidado, setConvidado] = useState(lerConvidado)
  // true depois de "Criar conta" no modo convidado: o login avisa que os dados vão junto
  const [levandoDados, setLevandoDados] = useState(false)
  const usuario = pessoa || (convidado ? USUARIO_CONVIDADO : null)
  const [verificandoLogin, setVerificandoLogin] = useState(true)
  const [erroLogin, setErroLogin] = useState("")

  // O objeto do usuário muda por dentro (nome); este contador força a tela a redesenhar
  const [, setVersaoPerfil] = useState(0)

  useEffect(() => {
    return onAuthStateChanged(auth, (logada) => {
      if (logada) {
        // Entrou numa conta: o modo convidado acaba (os dados do aparelho sobem para a conta)
        try { localStorage.removeItem(CHAVE_CONVIDADO) } catch { /* sem armazenamento */ }
        setConvidado(false)
        setLevandoDados(false)
      }

      setUsuario(logada)
      setVerificandoLogin(false)
    })
  }, [])

  function entrarComGoogle() {
    setErroLogin("")

    signInWithPopup(auth, provider).catch((erro) => {

      if (
        erro.code === "auth/popup-closed-by-user" ||
        erro.code === "auth/cancelled-popup-request"
      ) {
        return
      }

      if (erro.code === "auth/popup-blocked") {
        signInWithRedirect(auth, provider)
        return
      }

      setErroLogin("Não foi possível entrar. Tente novamente.")
    })
  }

  // Cada função devolve o texto do erro, ou null quando deu certo.

  async function entrarComEmail(email, senha) {
    setErroLogin("")

    try {
      await signInWithEmailAndPassword(auth, email.trim(), senha)
      return null
    } catch (erro) {
      return mensagemErroAuth(erro.code)
    }
  }

  async function criarContaComEmail(email, senha) {
    setErroLogin("")

    try {
      await createUserWithEmailAndPassword(auth, email.trim(), senha)
      return null
    } catch (erro) {
      return mensagemErroAuth(erro.code)
    }
  }

  async function recuperarSenha(email) {
    try {
      await sendPasswordResetEmail(auth, email.trim())
      return null
    } catch (erro) {
      // Não revela se o e-mail tem conta ou não
      return erro.code === "auth/user-not-found" ? null : mensagemErroAuth(erro.code)
    }
  }

  function entrarComoConvidado() {
    setErroLogin("")

    try { localStorage.setItem(CHAVE_CONVIDADO, "1") } catch { /* sem armazenamento */ }

    setConvidado(true)
  }

  // Vai para o login mantendo os dados do aparelho (eles sobem para a conta)
  function criarContaDoConvidado() {
    try { localStorage.removeItem(CHAVE_CONVIDADO) } catch { /* sem armazenamento */ }

    setLevandoDados(true)
    setConvidado(false)
  }

  // Volta do login para o modo convidado (quando a pessoa desistiu de criar a conta)
  function voltarAoConvidado() {
    setLevandoDados(false)
    entrarComoConvidado()
  }

  // Sai do modo convidado e apaga os dados deste aparelho
  function apagarConvidado() {
    CHAVES_LOCAIS.forEach((chave) => localStorage.removeItem(chave))
    try { localStorage.removeItem(CHAVE_CONVIDADO) } catch { /* sem armazenamento */ }
    window.location.reload()
  }

  function sair() {
    // Convidado não tem sessão: sair daqui apagaria os dados sem querer
    if (convidado && !pessoa) {
      return
    }

    signOut(auth).then(() => {

      // Limpa a cópia local para ninguém ver seus dados neste aparelho
      CHAVES_LOCAIS.forEach((chave) => localStorage.removeItem(chave))

      window.location.reload()
    })
  }

  // ----- Perfil -----

  // Devolve o texto do erro, ou null quando deu certo
  async function salvarNome(nome) {
    const erro = validarNomePerfil(nome)

    if (erro) {
      return erro
    }

    try {
      await updateProfile(auth.currentUser, { displayName: nome.trim() })
      setVersaoPerfil((v) => v + 1)
      return null
    } catch (erro) {
      return mensagemErroAuth(erro.code)
    }
  }

  async function enviarRedefinicaoDeSenha() {
    try {
      await sendPasswordResetEmail(auth, auth.currentUser.email)
      return null
    } catch (erro) {
      return mensagemErroAuth(erro.code)
    }
  }

  // Apaga os dados da nuvem e a conta de login. Antes, pede a senha (ou o login
  // do Google de novo) para confirmar que é a própria pessoa.
  // Devolve { erro, nuvemApagada }: se a nuvem já foi apagada e o login não,
  // o app não pode voltar a sincronizar (senão recriaria os dados).
  async function excluirConta(senha) {
    const pessoa = auth.currentUser

    if (!pessoa) {
      return { erro: "Você não está conectado.", nuvemApagada: false }
    }

    try {
      if (usaSenha(pessoa.providerData)) {
        if (!senha) {
          return { erro: "Digite sua senha para confirmar.", nuvemApagada: false }
        }

        await reauthenticateWithCredential(pessoa, EmailAuthProvider.credential(pessoa.email, senha))
      } else {
        await reauthenticateWithPopup(pessoa, provider)
      }
    } catch (erro) {
      const cancelou = erro.code === "auth/popup-closed-by-user" || erro.code === "auth/cancelled-popup-request"

      return {
        erro: cancelou ? "Confirmação cancelada. Nada foi excluído." : mensagemErroAuth(erro.code),
        nuvemApagada: false
      }
    }

    await sairDosGrupos(pessoa.uid)

    try {
      // As cópias de backup ficam numa subpasta, que não some junto com o documento
      try {
        const copias = await getDocs(collection(db, "usuarios", pessoa.uid, "backups"))
        await Promise.all(copias.docs.map((d) => deleteDoc(d.ref)))
      } catch (erro) {
        // Regras antigas (sem a pasta de cópias): não há o que apagar
        if (erro?.code !== "permission-denied") {
          throw erro
        }
      }

      await deleteDoc(doc(db, "usuarios", pessoa.uid))
    } catch {
      return { erro: "Não foi possível apagar seus dados da nuvem. Nada foi excluído, tente de novo.", nuvemApagada: false }
    }

    try {
      await deleteUser(pessoa)
    } catch {
      return {
        erro: "Seus dados foram apagados, mas não foi possível excluir o login. Recarregue a página, entre de novo e repita a exclusão.",
        nuvemApagada: true
      }
    }

    CHAVES_LOCAIS.forEach((chave) => localStorage.removeItem(chave))
    localStorage.removeItem("migrado_" + pessoa.uid)
    window.location.reload()

    return { erro: null, nuvemApagada: true }
  }

  return {
    usuario,
    convidado: Boolean(convidado && !pessoa),
    levandoDados,
    entrarComoConvidado,
    criarContaDoConvidado,
    voltarAoConvidado,
    apagarConvidado,
    verificandoLogin,
    erroLogin,
    entrarComGoogle,
    entrarComEmail,
    criarContaComEmail,
    recuperarSenha,
    sair,
    salvarNome,
    enviarRedefinicaoDeSenha,
    excluirConta
  }
}
