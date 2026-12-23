import { useFrame, type ThreeEvent } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import {
  CanvasTexture, CapsuleGeometry, CylinderGeometry, Group, LatheGeometry, MeshBasicMaterial,
  MeshPhysicalMaterial, SRGBColorSpace, SphereGeometry, TorusGeometry, Vector2, type BufferGeometry,
} from 'three'
import { Mola } from '../movimento/mola.ts'
import { Corredor } from './Corredor.tsx'
import { estado } from './estado.ts'
import { COR, almofada, caixaMacia, juntar, massinha, peca, placa } from './massinha.ts'
import { CORPO, FAIXA, FUROS, JANELA, JANELAS, JANELA_APAGADA, PARABRISA, PORTA } from './medidas.ts'

const LADO = CORPO.z / 2
const FRENTE = CORPO.x / 2
const RODA = 0.47
const OLHO = 0.4
const ACHATADO = 0.62
const DISTANCIA = 17
const GIRO: [number, number, number] = [0, Math.PI / 2, 0]

/** Corpo de pão de forma: teto abaulado e cintura levemente mais larga. */
const lataria = () => caixaMacia(CORPO.x, CORPO.y, CORPO.z, CORPO.raio, [36, 26, 22], (p) => {
  const u = p.x / (CORPO.x / 2), w = p.z / LADO, topo = Math.max(0, p.y / (CORPO.y / 2))
  p.y += 0.34 * topo ** 6 * (1 - u * u * 0.85) * (1 - w * w * 0.85) + CORPO.base + CORPO.y / 2
})

function pecasFixas(): BufferGeometry {
  const p: BufferGeometry[] = []
  for (const lado of [1, -1])
    for (const x of lado === 1 ? JANELAS : [...JANELAS, 1.1])
      p.push(peca(placa(JANELA.l + 0.16, JANELA.a + 0.16, JANELA.r + 0.08, 0.14, 0.06, 0.1), COR.lataria, [x, JANELA.y, lado * (LADO - 0.01)]))
  p.push(peca(placa(PORTA.l + 0.18, PORTA.a + 0.18, PORTA.r + 0.09, 0.16, 0.07, 0.12), COR.corda, [PORTA.x, PORTA.y, LADO - 0.03]))
  for (const f of [1, -1])
    p.push(peca(placa(PARABRISA.l + 0.18, PARABRISA.a + 0.18, PARABRISA.r + 0.09, 0.16, 0.07, 0.12), COR.lataria, [f * (FRENTE - 0.01), PARABRISA.y, 0], GIRO))

  // Friso amarelo em volta, interrompido pela porta.
  const friso = (l: number) => almofada(l, 0.12, 0.12, 0.06, 2)
  p.push(peca(friso(2.5), COR.corda, [-0.5, FAIXA, LADO + 0.01]), peca(friso(3.4), COR.corda, [0, FAIXA, -LADO - 0.01]))

  // Para-choques gorduchos, com lanternas atrás.
  for (const f of [1, -1]) p.push(peca(almofada(0.34, 0.32, 2.16, 0.16), COR.corda, [f * (FRENTE + 0.04), 0.56, 0]))
  for (const z of [0.78, -0.78]) p.push(peca(almofada(0.16, 0.42, 0.26, 0.08), COR.alerta, [-FRENTE - 0.02, 1.0, z]))
  // Setas ao lado dos olhos.
  for (const z of [0.98, -0.98]) p.push(peca(new SphereGeometry(0.1, 16, 12), COR.alerta, [FRENTE - 0.1, 1.42, z * 0.98], [0, 0, 0], [0.8, 1, 1]))

  // Retrovisores: orelhas.
  for (const z of [1, -1]) {
    p.push(peca(new CapsuleGeometry(0.055, 0.42, 6, 12), COR.vinho, [FRENTE - 0.28, 2.34, z * 1.18], [Math.PI / 2, 0, 0]))
    p.push(peca(almofada(0.2, 0.52, 0.32, 0.1), COR.vinho, [FRENTE - 0.22, 2.2, z * 1.42], [0, z * -0.2, 0]))
  }

  // Letreiro do destino, no alto da testa.
  p.push(peca(almofada(0.26, 0.5, 1.5, 0.13), COR.vinho, [FRENTE - 0.2, 3.0, 0], [0, 0, 0.1]))
  // Para-lamas.
  for (const z of [LADO - 0.05, -LADO + 0.05])
    for (const x of RODAS_X) p.push(peca(new TorusGeometry(RODA + 0.07, 0.085, 8, 20, Math.PI), COR.vinho, [x, RODA, z]))
  // Degrau e fundo escuro, para a barriga não parecer oca.
  p.push(peca(almofada(3.9, 0.3, 1.9, 0.12), COR.pneu, [0, 0.46, 0]))
  return juntar(p)
}

const RODAS_X = [-1.3, 0.02]

function roda(): BufferGeometry {
  const perfil = [[0, -0.2], [0.28, -0.2], [0.38, -0.19], [0.45, -0.12], [RODA, 0], [0.45, 0.12], [0.38, 0.19], [0.28, 0.2], [0.25, 0.15], [0, 0.15]]
  const pneu = new LatheGeometry(perfil.map(([x, y]) => new Vector2(x, y)), 28).rotateX(Math.PI / 2)
  const pecas = [peca(pneu, COR.pneu), peca(new SphereGeometry(0.27, 18, 10), COR.lataria, [0, 0, 0.13], [0, 0, 0], [1, 1, 0.42])]
  for (let k = 0; k < 5; k++) {
    const a = (k / 5) * Math.PI * 2
    pecas.push(peca(new SphereGeometry(0.045, 8, 5), COR.corda, [Math.cos(a) * 0.16, Math.sin(a) * 0.16, 0.22]))
  }
  return juntar(pecas)
}

/** Cada folha gira na borda de fora. A origem fica na dobradiça. */
function folha(lado: 1 | -1): BufferGeometry {
  const l = PORTA.l / 2 - 0.01
  return juntar([
    peca(placa(l, PORTA.a - 0.04, 0.13, 0.1, 0.04, 0.11), COR.coral, [(lado * l) / 2, 0, 0]),
    peca(almofada(l - 0.06, 0.62, 0.09, 0.04), COR.coral, [(lado * l) / 2, -0.52, 0]),
    peca(new CapsuleGeometry(0.03, 0.34, 4, 8), COR.corda, [lado * (l - 0.06), 0.1, 0.07]),
  ])
}

function letreiro(): CanvasTexture {
  const c = document.createElement('canvas')
  c.width = 512; c.height = 160
  const t = new CanvasTexture(c)
  t.colorSpace = SRGBColorSpace
  const pintar = () => {
    const x = c.getContext('2d')!
    x.fillStyle = COR.noite
    x.fillRect(0, 0, 512, 160)
    x.fillStyle = COR.lataria
    x.font = '900 128px "Anybody Variable", system-ui, sans-serif'
    x.textAlign = 'center'; x.textBaseline = 'middle'
    x.fillText('ALÔ?', 256, 88, 460)
    t.needsUpdate = true
  }
  pintar()
  document.fonts.load('900 128px "Anybody Variable"').then(pintar, () => {})
  return t
}

export function Onibus({ parado }: { parado: boolean }) {
  const corpo = useRef<Group>(null)
  const onibus = useRef<Group>(null)
  const rodas = useRef<Group>(null)
  const folhas = useRef<Group>(null)
  const olhos = useRef<Group>(null)

  const g = useMemo(() => ({
    lataria: lataria(), fixas: pecasFixas(), roda: roda(), folhaA: folha(1), folhaB: folha(-1),
    globo: peca(new SphereGeometry(OLHO, 28, 18), '#ffffff', [0, 0, 0], [0, 0, 0], [ACHATADO, 1, 1]),
    aro: peca(new TorusGeometry(OLHO + 0.02, 0.085, 10, 32), COR.vinho, [0, 0, 0], GIRO),
    palpebra: peca(new SphereGeometry(OLHO * 1.08, 32, 16, 0, Math.PI * 2, 0, Math.PI * 0.72), COR.vinho),
    pupila: new SphereGeometry(0.2, 24, 16).scale(0.42, 1, 1),
    luz: new SphereGeometry(0.062, 12, 10),
    vidro: placa(JANELA.l, JANELA.a, JANELA.r, 0.02, 0.005), vidroFrente: placa(PARABRISA.l, PARABRISA.a, PARABRISA.r, 0.02, 0.005),
    placaLetreiro: almofada(0.02, 0.36, 1.28, 0.01, 2), toque: new CylinderGeometry(1.7, 1.7, 3, 8),
  }), [])

  const m = useMemo(() => ({
    lataria: massinha({
      ondas: 0.05,
      recorte: `${FUROS}
        diffuseColor.rgb = vMassa.y < ${FAIXA.toFixed(2)} ? vec3(0.205, 0.0194, 0.0802) : vec3(1.0, 0.8796, 0.7157);`,
    }),
    massa: massinha(),
    olho: massinha({ ondas: 0, roughness: 0.18, clearcoat: 1, clearcoatRoughness: 0.08, emissive: '#fff3c8', emissiveIntensity: 0.22 }),
    pupila: new MeshPhysicalMaterial({ color: COR.tinta, roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.05 }),
    luz: new MeshBasicMaterial({ color: '#ffffff' }),
    vidro: new MeshPhysicalMaterial({ color: '#ffd9b0', transparent: true, opacity: 0.2, roughness: 0.08, depthWrite: false }),
    apagada: new MeshPhysicalMaterial({ color: '#160818', roughness: 0.16, clearcoat: 1, clearcoatRoughness: 0.1 }),
    letreiro: new MeshBasicMaterial({ map: letreiro() }),
  }), [])

  const v = useRef({
    altura: new Mola(0, 190, 9), frente: new Mola(0, 120, 8), balanco: new Mola(0, 90, 6),
    olhoX: new Mola(0, 160, 20), olhoY: new Mola(0, 160, 20), palpebra: new Mola(0, 260, 26),
    x: -DISTANCIA, vel: 0, piscar: 2.5, relogio: 0, fechado: 0,
  })

  useFrame((_, dtBruto) => {
    const s = v.current
    const dt = Math.min(dtBruto, 0.05)
    if (!corpo.current || !onibus.current || !rodas.current || !folhas.current || !olhos.current || dt <= 0) return
    s.relogio += dt

    // A freada vem da própria desaceleração: a frente mergulha e depois assenta.
    const x = -DISTANCIA * (1 - estado.chegada)
    const vel = (x - s.x) / dt
    const acel = Math.max(-60, Math.min(60, (vel - s.vel) / dt))
    s.x = x; s.vel = vel
    if (!parado) s.frente.empurrar(acel * dt * 0.075)
    onibus.current.position.x = x
    for (const r of rodas.current.children) r.rotation.z = -x / RODA

    while (estado.cutucadas > 0) {
      estado.cutucadas--
      s.altura.empurrar(-2.6); s.balanco.empurrar(0.9); s.fechado = 0.12
    }
    const respiro = parado ? 0 : Math.sin(s.relogio * 1.9) * 0.012 + Math.sin(s.relogio * 31) * 0.0016
    const a = s.altura.passo(dt)
    corpo.current.position.y = a * 0.35 + respiro
    corpo.current.scale.set(1 - a * 0.12, 1 + a * 0.22 + respiro * 0.5, 1 - a * 0.12)
    corpo.current.rotation.z = -s.frente.passo(dt) * 0.4
    corpo.current.rotation.x = s.balanco.passo(dt) * 0.12 + (parado ? 0 : Math.sin(s.relogio * 0.8) * 0.004)

    // Folhas para dentro, uma um pouco depois da outra.
    const abrir = (atraso: number) => Math.max(0, Math.min(1.08, estado.porta * (1 + atraso) - atraso)) * 1.5
    folhas.current.children[0]!.rotation.y = abrir(0)
    folhas.current.children[1]!.rotation.y = -abrir(0.18)

    // Olhos: seguem o dedo, piscam e ficam com sono.
    s.olhoX.alvo = estado.olhar.x; s.olhoY.alvo = estado.olhar.y
    const ox = s.olhoX.passo(dt), oy = s.olhoY.passo(dt)
    s.piscar -= dt; s.fechado -= dt
    if (s.piscar < 0) { s.fechado = 0.11; s.piscar = 2.2 + ((s.relogio * 7.3) % 3.4) }
    const parada = (performance.now() - estado.ultimoGesto) / 1000
    const sono = Math.max(0, Math.min(1, (parada - 7) / 5)) * (0.86 + 0.14 * Math.sin(s.relogio * 0.7))
    s.palpebra.alvo = s.fechado > 0 ? 1 : 0.3 + sono * 0.36
    const p = s.palpebra.passo(dt)
    // A pupila desliza sobre o globo. O raio é limitado, senão nos cantos ela afunda e o olho fica branco.
    const longe = Math.max(1, Math.hypot(ox, oy))
    const py = (oy / longe) * 0.13, pz = (-ox / longe) * 0.15
    const px = ACHATADO * Math.sqrt(OLHO * OLHO - py * py - pz * pz)
    for (const o of olhos.current.children) {
      const pupila = o.children[2]!
      // Gira a casca dentro do grupo achatado, para acompanhar o formato do olho.
      const palpebra = o.children[3]!.children[0]!
      pupila.position.set(px - 0.033, py, pz)
      pupila.rotation.set(0, -Math.atan2(pz, px / ACHATADO ** 2), Math.atan2(py, px / ACHATADO ** 2))
      pupila.children[1]!.visible = p < 0.45
      palpebra.rotation.z = 1.91 - p * 2.27
    }
  })

  const cutucar = (e: ThreeEvent<PointerEvent>) => { e.stopPropagation(); estado.cutucadas++ }

  return (
    <group ref={onibus} position-x={-DISTANCIA}>
      <group ref={corpo}>
        <mesh geometry={g.lataria} material={m.lataria} castShadow receiveShadow />
        <mesh geometry={g.fixas} material={m.massa} castShadow receiveShadow />
        <Corredor />
        {JANELAS.map((x, i) => (
          <mesh key={x} geometry={g.vidro} material={i === JANELA_APAGADA ? m.apagada : m.vidro} position={[x, JANELA.y, LADO - 0.02]} />
        ))}
        <mesh geometry={g.vidroFrente} material={m.vidro} position={[FRENTE - 0.02, PARABRISA.y, 0]} rotation={GIRO} />
        <mesh geometry={g.placaLetreiro} material={m.letreiro} position={[FRENTE - 0.062, 3.005, 0]} rotation-z={0.1} />
        <group ref={folhas}>
          <mesh geometry={g.folhaA} material={m.massa} position={[PORTA.x - PORTA.l / 2, PORTA.y, LADO - 0.06]} castShadow />
          <mesh geometry={g.folhaB} material={m.massa} position={[PORTA.x + PORTA.l / 2, PORTA.y, LADO - 0.06]} castShadow />
        </group>
        <group ref={olhos}>
          {[0.56, -0.56].map((z) => (
            <group key={z} position={[FRENTE + 0.02, 1.12, z]}>
              <mesh geometry={g.aro} material={m.massa} castShadow />
              <mesh geometry={g.globo} material={m.olho} />
              <group>
                <mesh geometry={g.pupila} material={m.pupila} />
                <mesh geometry={g.luz} material={m.luz} position={[0.075, 0.08, -0.07]} />
              </group>
              <group scale={[0.72, 1, 1]}><mesh geometry={g.palpebra} material={m.massa} /></group>
            </group>
          ))}
        </group>
        <mesh geometry={g.toque} visible={false} position={[0, 1.6, 0]} onPointerDown={cutucar} />
      </group>
      <group ref={rodas}>
        {RODAS_X.flatMap((x) => [1, -1].map((z) => (
          <mesh key={`${x}${z}`} geometry={g.roda} material={m.massa} position={[x, RODA, z * (LADO - 0.12)]} scale-z={z} castShadow />
        )))}
      </group>
    </group>
  )
}
