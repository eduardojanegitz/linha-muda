import { useMemo } from 'react'
import { CapsuleGeometry, CylinderGeometry, MeshBasicMaterial, SphereGeometry, type BufferGeometry } from 'three'
import { COR, almofada, juntar, massinha, peca, placa } from './massinha.ts'

/** Prédios de massinha: x, profundidade, largura, altura, cor. */
const PREDIOS: [number, number, number, number, string][] = [
  [-9.6, -8.4, 2.4, 2.5, '#d9737c'], [-6.9, -9.4, 2.1, 3.3, '#cf6878'], [-4.4, -8.6, 2.3, 2.1, '#df7f80'],
  [-1.8, -9.6, 2.1, 3.0, '#cb6376'], [0.8, -8.6, 2.5, 2.3, '#da757d'], [3.5, -9.6, 2.2, 3.5, '#cf6878'],
  [6.2, -8.6, 2.5, 2.4, '#df7f80'], [9.0, -9.6, 2.3, 3.2, '#cb6376'], [11.9, -8.8, 2.5, 2.5, '#da757d'], [-12.4, -9.2, 2.4, 3.0, '#cb6376'],
]

export function Ponto() {
  const { fixas, janelas, poste } = useMemo(() => {
    const p: BufferGeometry[] = []
    const acesas: BufferGeometry[] = []
    // Rua, meio-fio e calçada.
    p.push(peca(almofada(60, 0.5, 6.4, 0.1, 2), '#86395f', [0, -0.25, -1.2]))
    for (let x = -14; x < 15; x += 2.4) p.push(peca(almofada(1.2, 0.05, 0.16, 0.025, 2), COR.lataria, [x, 0.01, -2.2]))
    p.push(peca(almofada(60, 0.62, 0.34, 0.12, 3), COR.lataria, [0, -0.13, 1.92]))
    p.push(peca(almofada(60, 0.6, 12, 0.1, 2), '#e8807a', [0, -0.15, 8.0]))
    p.push(peca(almofada(60, 0.7, 8, 0.2, 2), '#b8526a', [0, -0.1, -8.6]))

    // Piso tátil junto ao meio-fio.
    p.push(peca(almofada(60, 0.08, 0.5, 0.03, 2), COR.corda, [0, 0.16, 2.62]))
    for (let x = -3.5; x < 5; x += 0.3)
      for (const z of [2.5, 2.74]) p.push(peca(new SphereGeometry(0.08, 7, 3, 0, Math.PI * 2, 0, Math.PI / 2), COR.corda, [x, 0.19, z], [0, 0, 0], [1, 0.55, 1]))

    // Placa do ponto, virada para quem espera. No lugar do desenho do ônibus, um telefone.
    const poste = juntar([
      peca(new CapsuleGeometry(0.07, 2.7, 8, 16), COR.banco, [0, 1.5, 0]),
      peca(new CylinderGeometry(0.24, 0.3, 0.14, 24), COR.vinho, [0, 0.2, 0]),
      peca(placa(0.84, 0.84, 0.28, 0.2, 0.085), COR.corda, [0, 3.0, 0.05]),
      peca(almofada(0.44, 0.12, 0.1, 0.05), COR.tinta, [0, 3.08, 0.17]),
      peca(almofada(0.17, 0.2, 0.12, 0.055), COR.tinta, [-0.18, 2.99, 0.17]),
      peca(almofada(0.17, 0.2, 0.12, 0.055), COR.tinta, [0.18, 2.99, 0.17]),
    ])
    poste.rotateY(0.66).translate(0, 0, 3.2)

    // Cidade.
    PREDIOS.forEach(([x, z, l, a, cor], i) => {
      p.push(peca(almofada(l, a, l * 0.8, 0.34), cor, [x, a / 2 + 0.1, z]))
      for (let k = 0; k < 4; k++) {
        const acesa = (i * 7 + k * 5) % 4 === 0
        const j = peca(almofada(0.34, 0.44, 0.08, 0.08, 1), acesa ? '#ffd98a' : '#b04d6c',
          [x + ((k % 2) - 0.5) * 0.9, a - 0.55 - Math.floor(k / 2) * 0.7, z + l * 0.4])
        ;(acesa ? acesas : p).push(j)
      }
    })
    // Arbustos fofos entre a rua e os prédios.
    for (let x = -11; x < 12; x += 2.7) {
      const r = 0.55 + ((x * 13) % 1 + 1) % 1 * 0.35
      p.push(peca(new SphereGeometry(r, 16, 10), '#a03f66', [x, 0.42, -5.4], [0, 0, 0], [1.25, 0.95, 0.8]))
    }
    return { fixas: juntar(p), janelas: juntar(acesas), poste }
  }, [])
  const massa = useMemo(() => massinha({ roughness: 0.68, clearcoat: 0.2 }), [])
  const luz = useMemo(() => new MeshBasicMaterial({ vertexColors: true }), [])

  return (
    <group>
      <mesh geometry={fixas} material={massa} receiveShadow />
      <mesh geometry={poste} material={massa} castShadow />
      <mesh geometry={janelas} material={luz} />
    </group>
  )
}
