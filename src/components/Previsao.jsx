import { brl } from "../utils/formatar"

// Início: como o mês deve terminar (quanto deve sobrar ou faltar).
function Previsao({ previsao }) {

  const { saldoHoje, saldoPrevisto, diasRestantes, gastoProjetado, saidasPendentes, entradasPendentes, dadosSuficientes } = previsao

  const negativo = saldoPrevisto < 0
  const ritmo = dadosSuficientes && diasRestantes > 0 ? gastoProjetado / diasRestantes : 0
  const dias = `${diasRestantes} ${diasRestantes === 1 ? "dia" : "dias"}`
  const sobraPouco = !negativo && saldoHoje > 0 && saldoPrevisto < saldoHoje * 0.2

  let texto = "Poucos dados ainda para projetar o ritmo do mês."

  if (dadosSuficientes) {
    const abertura = negativo ? "Fecha no vermelho." : sobraPouco ? "Fecha no azul, mas sobra pouco." : "Fecha no azul."
    texto = `${abertura} No ritmo de ${brl(ritmo).replace(",00", "")} por dia, faltando ${dias}.`
  }

  return (
    <section className={negativo ? "prev negativa" : "prev"} aria-label="Previsão do mês">

      <h2>Como o mês deve terminar</h2>

      <p className="prev-grande valor-privado">{brl(saldoPrevisto)}</p>

      <p className="prev-texto">{texto}</p>

      <ul className="prev-linhas">
        <li>
          <span>Saldo hoje</span>
          <i className="pontos" />
          <strong className="valor-privado">{brl(saldoHoje)}</strong>
        </li>

        <li>
          <span>Gasto previsto até o fim</span>
          <i className="pontos" />
          <strong className="valor-privado">{dadosSuficientes ? brl(gastoProjetado) : "poucos dados"}</strong>
        </li>

        {saidasPendentes > 0 && (
          <li>
            <span>Contas que ainda vencem</span>
            <i className="pontos" />
            <strong className="valor-privado">{brl(saidasPendentes)}</strong>
          </li>
        )}

        {entradasPendentes > 0 && (
          <li>
            <span>Mensais ainda a receber</span>
            <i className="pontos" />
            <strong className="valor-privado">+{brl(entradasPendentes)}</strong>
          </li>
        )}
      </ul>

    </section>
  )
}

export default Previsao
