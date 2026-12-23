import { useFrame } from '@react-three/fiber'
import { useLayoutEffect, useMemo, useRef } from 'react'
import {
  BackSide, CapsuleGeometry, CatmullRomCurve3, Group, InstancedMesh, Matrix4, MeshBasicMaterial, PointLight, TorusGeometry, TubeGeometry, Vector3,
} from 'three'
import { estado } from './estado.ts'
import { COR, almofada, juntar, massinha, peca } from './massinha.ts'
import { CORPO, FUROS, PISO } from './medidas.ts'

const TETO = CORPO.base + CORPO.y - 0.1
const BANCOS = [-1.5, -0.86, -0.22, 0.42]
const ALCAS = [-1.35, -0.75, -0.15, 0.45]

/** Interior de verdade, visível pelas janelas e pela porta antes de a câmera entrar. */
export function Corredor() {
  const bancos = useRef<InstancedMesh>(null)
  const alcas = useRef<Group>(null)
  const luz = useRef<PointLight>(null)

  const g = useMemo(() => {
    const cano = (pontos: [number, number, number][], raio: number) =>
      new TubeGeometry(new CatmullRomCurve3(pontos.map((p) => new Vector3(...p))), 24, raio, 8)
    return {
      parede: peca(almofada(CORPO.x - 0.14, TETO - PISO + 0.2, CORPO.z - 0.14, 0.34, 6), '#f3c9a4', [0, (TETO + PISO) / 2 - 0.05, 0]),
      banco: juntar([
        peca(almofada(0.46, 0.2, 0.62, 0.1, 2), COR.banco, [0, 0.36, 0]),
        peca(almofada(0.18, 0.72, 0.62, 0.09), COR.banco, [-0.2, 0.68, 0], [0, 0, 0.1]),
        peca(almofada(0.13, 0.2, 0.42, 0.06, 2), COR.lataria, [-0.235, 1.06, 0], [0, 0, 0.1]),
        peca(almofada(0.2, 0.3, 0.3, 0.06, 1), COR.vinho, [0, 0.14, 0]),
      ]),
      fixas: juntar([
        peca(almofada(CORPO.x - 0.2, 0.12, CORPO.z - 0.2, 0.05), '#6b2347', [0, PISO - 0.04, 0]),
        peca(almofada(3.4, 0.03, 0.5, 0.015), '#a43f63', [-0.1, PISO + 0.03, 0]),
        ...[0.4, -0.4].map((z) => peca(cano([[-1.85, TETO - 0.3, z], [0, TETO - 0.27, z], [1.0, TETO - 0.3, z]], 0.032), COR.corda)),
        ...[[-0.54, 0.4], [-0.54, -0.4], [0.72, 0.4], [0.72, -0.4]].map(([x, z]) =>
          peca(new CapsuleGeometry(0.032, TETO - PISO - 0.3, 6, 12), COR.corda, [x!, (TETO + PISO) / 2 - 0.12, z!])),
        // A cordinha, com a barriga que a gravidade faz entre os ganchos.
        ...[0.94, -0.94].map((z) => peca(cano([[-1.8, 2.5, z], [-1.2, 2.44, z], [-0.6, 2.5, z], [0, 2.44, z], [0.6, 2.5, z]], 0.018), COR.corda)),
        peca(new CapsuleGeometry(0.05, 0.1, 6, 12), COR.alerta, [0.6, 2.42, -0.94]),
      ]),
      alca: juntar([
        peca(almofada(0.05, 0.2, 0.07, 0.02, 2), COR.vinho, [0, -0.1, 0]),
        peca(new TorusGeometry(0.085, 0.024, 8, 18), COR.lataria, [0, -0.27, 0], [0, Math.PI / 2, 0]),
      ]),
      lampada: almofada(3.1, 0.05, 0.3, 0.025, 3),
    }
  }, [])
  const m = useMemo(() => ({
    parede: massinha({ side: BackSide, recorte: FUROS, ondas: 0.04, envMapIntensity: 0.5 }),
    massa: massinha(),
    lampada: new MeshBasicMaterial({ color: '#ffe2a8' }),
  }), [])

  useLayoutEffect(() => {
    const t = new Matrix4()
    BANCOS.flatMap((x) => [0.68, -0.68].map((z) => [x, z] as const))
      .forEach(([x, z], i) => bancos.current!.setMatrixAt(i, t.makeTranslation(x, PISO, z)))
    bancos.current!.instanceMatrix.needsUpdate = true
    bancos.current!.computeBoundingSphere()
  }, [])

  useFrame(({ clock }) => {
    const t = clock.elapsedTime
    alcas.current?.children.forEach((a, i) => { a.rotation.z = Math.sin(t * 1.7 + i * 0.6) * 0.09 })
    // Uma falha curta, de vez em quando.
    const falha = estado.noite > 0.5 && t % 9 < 0.09 ? 0.35 : 1
    if (luz.current) luz.current.intensity = (2.2 + estado.noite * 1.5) * falha
    m.lampada.color.set('#ffe2a8').multiplyScalar(falha)
  })

  return (
    <group>
      <mesh geometry={g.parede} material={m.parede} />
      <mesh geometry={g.fixas} material={m.massa} />
      <instancedMesh ref={bancos} args={[g.banco, m.massa, BANCOS.length * 2]} />
      <group ref={alcas}>
        {ALCAS.flatMap((x) => [0.4, -0.4].map((z) => (
          <mesh key={`${x}${z}`} geometry={g.alca} material={m.massa} position={[x, TETO - 0.3, z]} />
        )))}
      </group>
      <mesh geometry={g.lampada} material={m.lampada} position={[-0.2, TETO - 0.02, 0]} />
      <pointLight ref={luz} position={[-0.1, TETO - 0.35, 0]} color="#ffc27a" distance={3.6} decay={1.4} />
    </group>
  )
}
