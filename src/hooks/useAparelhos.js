import { useEffect, useRef } from 'react'
import { doc, setDoc } from 'firebase/firestore'

import { db } from '../firebase'
import { INTERVALO_MS, consumirPedido, deveSair, nomeDoAparelho, registrar } from '../utils/aparelhos'
import { novoId } from '../utils/formatar'

const CHAVE_ID = "aparelhoId"

// Id deste aparelho (fica no navegador; não é apagado ao sair da conta)
export function idDoAparelho() {
  try {
    let id = localStorage.getItem(CHAVE_ID)

    if (!id) {
      id = novoId()
      localStorage.setItem(CHAVE_ID, id)
    }

    return id
  } catch {
    return "sem-armazenamento"
  }
}

// Registra este aparelho no documento do usuário, atualiza o "último acesso"
// de tempos em tempos e sai da conta se outro aparelho pediu isso.
export function useAparelhos({ usuario, sincronizado, pausado = false, aparelhos, setAparelhos, onSair }) {
  const meuId = idDoAparelho()
  const listaRef = useRef(aparelhos)
  const saindo = useRef(false)

  listaRef.current = aparelhos

  // Alguém pediu a saída deste aparelho
  useEffect(() => {
    if (!usuario || !sincronizado || pausado || saindo.current) {
      return
    }

    if (deveSair(aparelhos, meuId)) {
      saindo.current = true

      // Marca o pedido como visto (e grava na nuvem) antes de sair, para não
      // sair de novo no próximo login
      const visto = consumirPedido(aparelhos, meuId, Date.now())

      setAparelhos(visto)

      setDoc(doc(db, "usuarios", usuario.uid), { aparelhos: visto }, { merge: true })
        .catch(() => {})
        .finally(onSair)
    }
  }, [usuario, sincronizado, pausado, aparelhos, meuId])

  // Registro ao abrir e a cada 10 minutos com o app visível
  useEffect(() => {
    if (!usuario || !sincronizado || pausado) {
      return undefined
    }

    const atualizar = () => {
      if (saindo.current || deveSair(listaRef.current, meuId)) {
        return
      }

      setAparelhos((atual) => registrar(atual, { id: meuId, nome: nomeDoAparelho(navigator.userAgent), agora: Date.now() }))
    }

    atualizar()

    const timer = setInterval(() => {
      if (document.visibilityState === "visible") atualizar()
    }, INTERVALO_MS)

    return () => clearInterval(timer)
  }, [usuario, sincronizado, pausado, meuId])
}
