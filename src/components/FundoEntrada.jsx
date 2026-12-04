import Guilhoche from "./Guilhoche"

// Fundo das telas de entrada: azul de cédula, roseta girando devagar e luzes que passeiam.
function FundoEntrada() {
    return (
        <div className="fundo-entrada" aria-hidden="true">
            <span className="fe-luz fe-luz-1" />
            <span className="fe-luz fe-luz-2" />
            <div className="fe-roseta"><Guilhoche w={1000} h={1000} cx={0.5} cy={0.5} raio={0.5} /></div>
            <div className="fe-ondas"><Guilhoche w={1600} h={900} cx={0.5} cy={0.5} raio={0.001} meet /></div>
            <span className="fe-vinheta" />
        </div>
    )
}

export default FundoEntrada
