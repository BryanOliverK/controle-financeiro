import { useCallback, useEffect, useRef, useState } from 'react'
import { collection, deleteDoc, doc, getDoc, getDocs, setDoc } from 'firebase/firestore'

import { db } from '../firebase'
import { montarBackup } from '../utils/backup'
import { idsParaApagar, limparListaBackups, precisaBackup, serializar } from '../utils/backupNuvem'

// Cópias automáticas na nuvem (usuarios/{uid}/backups/{id}).
// Uma por mês, criada sozinha depois de sincronizar; guarda as 6 mais recentes.
// Se as regras do Firestore ainda não liberam essa pasta, só mostra um aviso
// na tela do Perfil: o resto do app continua normal.
export function useBackupNuvem({ usuario, sincronizado, dados, pausado = false }) {
  const [lista, setLista] = useState([])
  const [carregando, setCarregando] = useState(false)
  const [erro, setErro] = useState("")
  const dadosRef = useRef(dados)
  const rodou = useRef("")

  dadosRef.current = dados

  const mensagemErro = (e) =>
    e?.code === "permission-denied"
      ? "regras"
      : "Não foi possível acessar as cópias na nuvem agora."

  const gravar = useCallback(async (manual) => {
    const conteudo = serializar(montarBackup(dadosRef.current))

    if (conteudo === null) {
      throw new Error("Seus dados passaram do tamanho de uma cópia na nuvem. Use o backup em arquivo.")
    }

    const agora = Date.now()
    const id = manual ? `m${agora}` : `a${agora}`

    await setDoc(doc(db, "usuarios", usuario.uid, "backups", id), {
      criadoEm: agora,
      qtd: dadosRef.current.transacoes.length,
      manual,
      conteudo
    })

    return { id, criadoEm: agora, qtd: dadosRef.current.transacoes.length, manual }
  }, [usuario])

  const ler = useCallback(async () => {
    const snap = await getDocs(collection(db, "usuarios", usuario.uid, "backups"))
    return limparListaBackups(snap.docs.map((d) => ({ id: d.id, ...d.data(), conteudo: undefined })))
  }, [usuario])

  // Automática: lê a lista e cria a do mês se faltar
  useEffect(() => {
    if (!usuario || !sincronizado || pausado || rodou.current === usuario.uid) {
      return undefined
    }

    rodou.current = usuario.uid
    let cancelado = false

    ;(async () => {
      setCarregando(true)

      try {
        let atual = await ler()

        if (precisaBackup(atual, Date.now(), dadosRef.current.transacoes.length)) {
          const nova = await gravar(false).catch(() => null)

          if (nova) {
            atual = limparListaBackups([nova, ...atual])
          }
        }

        const apagar = idsParaApagar(atual)

        await Promise.all(apagar.map((id) => deleteDoc(doc(db, "usuarios", usuario.uid, "backups", id)).catch(() => {})))

        if (!cancelado) {
          setLista(atual.filter((b) => !apagar.includes(b.id)))
          setErro("")
        }
      } catch (e) {
        if (!cancelado) setErro(mensagemErro(e))
      } finally {
        if (!cancelado) setCarregando(false)
      }
    })()

    return () => {
      cancelado = true
      rodou.current = ""
    }
  }, [usuario, sincronizado, pausado, ler, gravar])

  // Sem login: limpa
  useEffect(() => {
    if (!usuario) {
      setLista([])
      setErro("")
    }
  }, [usuario])

  async function criarAgora() {
    const nova = await gravar(true)
    const todas = limparListaBackups([nova, ...lista])
    const apagar = idsParaApagar(todas)

    await Promise.all(apagar.map((id) => deleteDoc(doc(db, "usuarios", usuario.uid, "backups", id)).catch(() => {})))
    setLista(todas.filter((b) => !apagar.includes(b.id)))
    setErro("")
  }

  // Texto JSON da cópia, para importar pelo mesmo caminho do backup em arquivo
  async function conteudoDe(id) {
    const snap = await getDoc(doc(db, "usuarios", usuario.uid, "backups", id))

    if (!snap.exists() || typeof snap.data().conteudo !== "string") {
      throw new Error("Essa cópia não foi encontrada.")
    }

    return snap.data().conteudo
  }

  return { lista, carregando, erro, criarAgora, conteudoDe }
}
