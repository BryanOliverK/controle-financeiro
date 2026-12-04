import { brl } from "../utils/formatar"
import { useContagem } from "../hooks/useContagem"
import Guilhoche from "./Guilhoche"

// Separa "R$ 2.847,60" em partes: o número grande e os centavos pequenos
function partes(valor) {
    const texto = brl(valor)
    const i = texto.lastIndexOf(",")
    if (i < 0) return { inteiro: texto, centavos: "" }
    return { inteiro: texto.slice(0, i), centavos: texto.slice(i) }
}

// O saldo é uma "cédula": os valores contam até o número final (animar = false mostra direto)
function Resumo({ saldo, entradas, saidas, animar = true }) {

    const saldoVisto = useContagem(saldo, animar)
    const entradasVistas = useContagem(entradas, animar)
    const saidasVistas = useContagem(saidas, animar)
    const s = partes(saldoVisto)
    const micro = "CONTROLE FINANCEIRO · SALDO DO MÊS · ".repeat(12)

    return (
        <div className="resumo">

            <div className="card saldo nota">
                <Guilhoche />
                <span className="nota-micro nota-micro-topo" aria-hidden="true">{micro}</span>

                <h3>Saldo</h3>
                <p className="nota-valor">
                    <span className="nota-inteiro">{s.inteiro}</span>
                    <span className="nota-centavos">{s.centavos}</span>
                </p>

                <div className="nota-fluxo">
                    <div className="entrada">
                        <small>Entrou</small>
                        <strong>{brl(entradasVistas)}</strong>
                    </div>
                    <div className="saida">
                        <small>Saiu</small>
                        <strong>{brl(saidasVistas)}</strong>
                    </div>
                </div>

                <span className="nota-micro nota-micro-base" aria-hidden="true">{micro}</span>
            </div>

        </div>
    )
}

export default Resumo
