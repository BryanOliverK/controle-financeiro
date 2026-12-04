// Mostra o texto letra por letra, cada uma subindo em seguida da outra.
// As letras ficam agrupadas por palavra para a quebra de linha nunca cortar uma palavra.
function Letras({ texto, atraso = 0, passo = 0.045 }) {
    let indice = 0
    return (
        <span className="letras" aria-label={texto}>
            {texto.split(" ").map((palavra, p) => (
                <span className="letras-palavra" key={p} aria-hidden="true">
                    {Array.from(palavra).map((letra) => {
                        const i = indice++
                        return (
                            <span className="letra-caixa" key={i}>
                                <span className="letra" style={{ animationDelay: `${atraso + i * passo}s` }}>{letra}</span>
                            </span>
                        )
                    })}
                </span>
            ))}
        </span>
    )
}

export default Letras
