// Foto do produto: reduz a imagem no aparelho (mantém a proporção) para caber
// no documento do usuário. Não dá para puxar a foto do link sem um servidor.

import { validarArquivoFoto } from "./foto"
import { fotoDesejoValida } from "./desejos"

export async function fotoDeProduto(arquivo) {
  const erro = validarArquivoFoto(arquivo)

  if (erro) {
    throw new Error(erro)
  }

  const url = URL.createObjectURL(arquivo)

  try {
    const imagem = await new Promise((resolver, rejeitar) => {
      const img = new Image()
      img.onload = () => resolver(img)
      img.onerror = () => rejeitar(new Error("Não consegui abrir essa imagem."))
      img.src = url
    })

    const { naturalWidth: larg, naturalHeight: alt } = imagem

    if (!larg || !alt) {
      throw new Error("Não consegui abrir essa imagem.")
    }

    for (const [maior, qualidade] of [[176, 0.78], [160, 0.66], [128, 0.62], [96, 0.6]]) {
      const escala = Math.min(1, maior / Math.max(larg, alt))
      const canvas = document.createElement("canvas")
      canvas.width = Math.max(1, Math.round(larg * escala))
      canvas.height = Math.max(1, Math.round(alt * escala))

      const ctx = canvas.getContext("2d")
      ctx.fillStyle = "#ffffff"
      ctx.fillRect(0, 0, canvas.width, canvas.height)
      ctx.drawImage(imagem, 0, 0, canvas.width, canvas.height)

      const texto = canvas.toDataURL("image/jpeg", qualidade)

      if (fotoDesejoValida(texto)) {
        return texto
      }
    }

    throw new Error("Não consegui reduzir essa imagem o bastante. Tente outra.")
  } finally {
    URL.revokeObjectURL(url)
  }
}
