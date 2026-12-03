import { useCallback, useEffect, useRef, useState } from 'react'
import { collection, deleteDoc, doc, getDoc, getDocs, onSnapshot, setDoc } from 'firebase/firestore'

import { db } from '../firebase'
import {
  VALIDADE_CONVITE_MS,
  conviteVencido,
  codigoValido,
  gerarCodigo,
  limparCodigo,
  limparLancamentos,
  limparNomeGrupo,
  limparNomeMembro
} from '../utils/grupo'

function novoId() {
  return globalThis.crypto?.randomUUID?.() || `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`
}

export function mensagemDeErro(e, padrao = "Não foi possível concluir agora. Tente de novo.") {
  if (e?.code === "permission-denied") {
    return "Sem permissão. Se você acabou de atualizar o app, publique as regras novas do Firestore (arquivo firestore.rules)."
  }

  if (e?.code === "unavailable" || e?.code === "network-request-failed") {
    return "Sem conexão com a nuvem agora."
  }

  return padrao
}

// Grupos de despesas divididas (grupos/{gid} com membros/ e despesas/).
// Usado só dentro da tela Grupos: as leituras só acontecem quando ela está aberta.
export function useGrupos({ usuario }) {
  const uid = usuario?.uid
  const [lista, setLista] = useState([])
  const [carregandoLista, setCarregandoLista] = useState(true)
  const [erro, setErro] = useState("")
  const [aberto, setAberto] = useState("")
  const [grupo, setGrupo] = useState(null)
  const [membros, setMembros] = useState([])
  const [lancamentos, setLancamentos] = useState([])
  const [carregandoGrupo, setCarregandoGrupo] = useState(false)
  const [indisponivel, setIndisponivel] = useState(false)

  // Meus grupos (ponteiros em usuarios/{uid}/grupos)
  useEffect(() => {
    if (!uid) return undefined

    return onSnapshot(
      collection(db, "usuarios", uid, "grupos"),
      (snap) => {
        setLista(
          snap.docs
            .map((d) => ({ id: d.id, nome: String(d.data().nome || "Grupo"), entrouEm: Number(d.data().entrouEm) || 0 }))
            .sort((a, b) => a.entrouEm - b.entrouEm)
        )
        setCarregandoLista(false)
        setErro("")
      },
      (e) => {
        setCarregandoLista(false)
        setErro(mensagemDeErro(e, "Não foi possível carregar seus grupos."))
      }
    )
  }, [uid])

  // Se o grupo aberto saiu da lista (saí ou foi excluído), fecha
  useEffect(() => {
    if (aberto && !carregandoLista && !lista.some((g) => g.id === aberto)) {
      setAberto("")
    }
  }, [aberto, lista, carregandoLista])

  // Grupo aberto: dados, membros e lançamentos em tempo real
  useEffect(() => {
    if (!uid || !aberto) {
      setGrupo(null)
      setMembros([])
      setLancamentos([])
      setIndisponivel(false)
      return undefined
    }

    setCarregandoGrupo(true)
    setIndisponivel(false)

    const falhou = (e) => {
      setCarregandoGrupo(false)

      if (e?.code === "permission-denied") setIndisponivel(true)
      else setErro(mensagemDeErro(e))
    }

    const paradas = [
      onSnapshot(doc(db, "grupos", aberto), (s) => {
        setGrupo(s.exists() ? { id: aberto, ...s.data() } : null)
        setCarregandoGrupo(false)
      }, falhou),

      onSnapshot(collection(db, "grupos", aberto, "membros"), (s) => {
        setMembros(s.docs.map((d) => ({
          uid: d.id,
          nome: limparNomeMembro(d.data().nome) || "Membro",
          entrouEm: Number(d.data().entrouEm) || 0
        })).sort((a, b) => a.entrouEm - b.entrouEm))
      }, falhou),

      onSnapshot(collection(db, "grupos", aberto, "despesas"), (s) => {
        setLancamentos(limparLancamentos(s.docs.map((d) => ({ id: d.id, ...d.data() }))))
      }, falhou)
    ]

    return () => paradas.forEach((p) => p && p())
  }, [uid, aberto])

  const abrir = useCallback((id) => setAberto(id), [])

  const executar = useCallback(async (acao, padrao) => {
    setErro("")

    try {
      return await acao()
    } catch (e) {
      const msg = e?.mensagemTela || mensagemDeErro(e, padrao)

      setErro(msg)
      return null
    }
  }, [])

  const criar = useCallback((nome, meuNome) => executar(async () => {
    const n = limparNomeGrupo(nome)

    if (!n) throw Object.assign(new Error("nome"), { mensagemTela: "Dê um nome ao grupo." })

    const gid = novoId()
    const agora = Date.now()

    await setDoc(doc(db, "grupos", gid), { nome: n, criador: uid, criadoEm: agora })
    await setDoc(doc(db, "grupos", gid, "membros", uid), { nome: limparNomeMembro(meuNome) || "Eu", entrouEm: agora })
    await setDoc(doc(db, "usuarios", uid, "grupos", gid), { nome: n, entrouEm: agora })
    setAberto(gid)

    return gid
  }, "Não foi possível criar o grupo."), [executar, uid])

  const entrar = useCallback((codigoDigitado, meuNome) => executar(async () => {
    if (!codigoValido(codigoDigitado)) {
      throw Object.assign(new Error("codigo"), { mensagemTela: "Esse código não parece certo. Ele tem 8 letras e números." })
    }

    const codigo = limparCodigo(codigoDigitado)
    const snap = await getDoc(doc(db, "convites", codigo))

    if (!snap.exists()) {
      throw Object.assign(new Error("inexistente"), { mensagemTela: "Código não encontrado. Confira com quem convidou." })
    }

    const convite = snap.data()

    if (conviteVencido(convite)) {
      throw Object.assign(new Error("vencido"), { mensagemTela: "Esse convite venceu. Peça um novo." })
    }

    const gid = convite.gid
    const agora = Date.now()

    try {
      await setDoc(doc(db, "grupos", gid, "membros", uid), { nome: limparNomeMembro(meuNome) || "Eu", codigo, entrouEm: agora })
    } catch (e) {
      throw Object.assign(e, { mensagemTela: e?.code === "permission-denied" ? "Não foi possível entrar com esse código. Peça um novo convite." : undefined })
    }

    await setDoc(doc(db, "usuarios", uid, "grupos", gid), { nome: String(convite.nomeGrupo || "Grupo"), entrouEm: agora })
    setAberto(gid)

    return gid
  }, "Não foi possível entrar no grupo."), [executar, uid])

  const convidar = useCallback((gid, nomeGrupo, meuNome) => executar(async () => {
    const codigo = gerarCodigo()
    const agora = Date.now()

    await setDoc(doc(db, "convites", codigo), {
      gid,
      nomeGrupo,
      criador: uid,
      criadorNome: limparNomeMembro(meuNome) || "Eu",
      criadoEm: agora,
      expira: agora + VALIDADE_CONVITE_MS
    })

    return { codigo, expira: agora + VALIDADE_CONVITE_MS }
  }, "Não foi possível gerar o convite."), [executar, uid])

  const revogarConvite = useCallback((codigo) => executar(
    () => deleteDoc(doc(db, "convites", codigo)),
    "Não foi possível cancelar o convite."
  ), [executar])

  const adicionarLancamento = useCallback((gid, lancamento) => executar(async () => {
    await setDoc(doc(db, "grupos", gid, "despesas", lancamento.id), { ...lancamento, criadoPor: uid })
    return true
  }, "Não foi possível salvar."), [executar, uid])

  const removerLancamento = useCallback((gid, id) => executar(async () => {
    await deleteDoc(doc(db, "grupos", gid, "despesas", id))
    return true
  }, "Não foi possível apagar."), [executar])

  const renomearMeuNome = useCallback((gid, nome) => executar(async () => {
    await setDoc(doc(db, "grupos", gid, "membros", uid), { nome: limparNomeMembro(nome) || "Eu" }, { merge: true })
    return true
  }, "Não foi possível salvar o nome."), [executar, uid])

  const sair = useCallback((gid) => executar(async () => {
    await deleteDoc(doc(db, "grupos", gid, "membros", uid))
    await deleteDoc(doc(db, "usuarios", uid, "grupos", gid))
    setAberto("")
    return true
  }, "Não foi possível sair do grupo."), [executar, uid])

  // Só quem criou: apaga lançamentos, membros e o próprio grupo
  const excluir = useCallback((gid) => executar(async () => {
    const despesas = await getDocs(collection(db, "grupos", gid, "despesas"))

    await Promise.all(despesas.docs.map((d) => deleteDoc(d.ref || doc(db, "grupos", gid, "despesas", d.id))))

    const todos = await getDocs(collection(db, "grupos", gid, "membros"))

    await Promise.all(
      todos.docs.filter((d) => d.id !== uid).map((d) => deleteDoc(d.ref || doc(db, "grupos", gid, "membros", d.id)))
    )

    await deleteDoc(doc(db, "grupos", gid, "membros", uid))
    await deleteDoc(doc(db, "grupos", gid))
    await deleteDoc(doc(db, "usuarios", uid, "grupos", gid))
    setAberto("")
    return true
  }, "Não foi possível excluir o grupo."), [executar, uid])

  // Grupo apagado por outra pessoa: tira o ponteiro quebrado da minha lista
  const esquecer = useCallback((gid) => executar(async () => {
    await deleteDoc(doc(db, "usuarios", uid, "grupos", gid))
    setAberto("")
    return true
  }, "Não foi possível remover."), [executar, uid])

  const limparErro = useRef(() => setErro(""))

  return {
    lista, carregandoLista, erro, limparErro: limparErro.current,
    aberto, grupo, membros, lancamentos, carregandoGrupo, indisponivel,
    abrir, criar, entrar, convidar, revogarConvite,
    adicionarLancamento, removerLancamento, renomearMeuNome, sair, excluir, esquecer
  }
}
