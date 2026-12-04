// A marca do app: uma cédula pequena com "R$". Desenha a moldura ao aparecer.
function MarcaCedula({ tamanho = 84 }) {
    return (
        <span className="marca-cedula" style={{ "--t": `${tamanho}px` }} aria-hidden="true">
            <span className="marca-moldura" />
            <span className="marca-rs">R$</span>
            <span className="marca-brilho" />
        </span>
    )
}

export default MarcaCedula
