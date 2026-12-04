import { useMemo } from "react"

// Textura de cédula: ondas finas e uma roseta, desenhadas uma vez só
function caminhos(w, h, cx, cy, raio) {
    const ondas = []
    const faixas = 26
    for (let i = 0; i < faixas; i++) {
        const base = (h / faixas) * i + 4
        let d = ""
        for (let x = 0; x <= w; x += 6) {
            const y = base + Math.sin(x * 0.021 + i * 0.5) * 9 * (0.55 + 0.45 * Math.sin(x * 0.006 + i * 0.12)) + Math.sin(x * 0.07 + i) * 1.6
            d += (x === 0 ? "M" : "L") + x + " " + y.toFixed(1)
        }
        ondas.push(d)
    }
    const rosetas = []
    for (let k = 0; k < 4; k++) {
        const R = raio * (1 - k * 0.13)
        const r = R * (0.31 + k * 0.012)
        const dd = R * (0.62 + k * 0.03)
        let d = ""
        for (let t = 0; t <= Math.PI * 2 * 10; t += 0.05) {
            const x = cx + (R - r) * Math.cos(t) + dd * Math.cos(((R - r) / r) * t)
            const y = cy + (R - r) * Math.sin(t) - dd * Math.sin(((R - r) / r) * t)
            d += (t === 0 ? "M" : "L") + x.toFixed(1) + " " + y.toFixed(1)
        }
        rosetas.push(d)
    }
    return { ondas, rosetas }
}

function Guilhoche({ w = 900, h = 260, cx = 0.84, cy = 0.5, raio = 0.62, meet = false }) {
    const { ondas, rosetas } = useMemo(() => caminhos(w, h, w * cx, h * cy, h * raio), [w, h, cx, cy, raio])
    return (
        <svg className="guilhoche" viewBox={`0 0 ${w} ${h}`} preserveAspectRatio={meet ? "xMidYMid slice" : "none"} aria-hidden="true">
            {ondas.map((d, i) => <path key={"o" + i} d={d} fill="none" stroke="currentColor" strokeWidth=".7" opacity=".22" />)}
            {rosetas.map((d, i) => <path key={"r" + i} d={d} fill="none" stroke="currentColor" strokeWidth=".6" opacity={0.42 - i * 0.07} />)}
        </svg>
    )
}

export default Guilhoche
