import { brl } from "../utils/formatar"
import { useContagem } from "../hooks/useContagem"
import Guilhoche from "./Guilhoche"

// Separa "R$ 2.847,60" em partes: o número grande e os centavos pequenos
function partes(valor) {
    const texto = brl(valor).replace(/^-?R\$\s?/, "")
    const negativo = valor < 0
    const i = texto.lastIndexOf(",")

    return {
        negativo,
        inteiro: i < 0 ? texto : texto.slice(0, i),
        centavos: i < 0 ? "" : texto.slice(i)
    }
}

// O saldo é uma "cédula": os valores contam até o número final (animar = false mostra direto).
// rotulo: "Saldo de dezembro"; mes: número do mês (aparece só no contorno); micro: o texto miúdo das bordas.
function Resumo({ saldo, entradas, saidas, animar = true, rotulo = "Saldo", mes = "", micro = "CONTROLE FINANCEIRO" }) {

    const saldoVisto = useContagem(saldo, animar)
    const entradasVistas = useContagem(entradas, animar)
    const saidasVistas = useContagem(saidas, animar)
    const s = partes(saldoVisto)
    const topo = (micro + "   ").repeat(30)
    const base = ("SALDO DO MÊS   CONTROLE FINANCEIRO   R$   ").repeat(30)

    return (
        <div className="resumo">

            <div className="card saldo nota">
                <Guilhoche />
                <span className="nota-moldura" aria-hidden="true" />
                <span className="nota-micro nota-micro-topo" aria-hidden="true">{topo}</span>
                {mes && <span className="nota-mes" aria-hidden="true">{mes}</span>}

                <div className="nota-conteudo">
                    <h3>{rotulo}</h3>

                    <p className="nota-valor">
                        <span className="nota-rs">{s.negativo ? "−R$" : "R$"}</span>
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
                </div>

                <span className="nota-micro nota-micro-base" aria-hidden="true">{base}</span>
            </div>

        </div>
    )
}

export default Resumo
