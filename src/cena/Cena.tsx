import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import {
  BackSide, Color, DirectionalLight, HemisphereLight, Mesh, MeshBasicMaterial, NeutralToneMapping, PCFShadowMap,
  PMREMGenerator, PerspectiveCamera, Scene, SphereGeometry, Vector3, BoxGeometry,
} from 'three'
import { FOV_DENTRO, VIRADA, enquadrar } from './camera.ts'
import { estado } from './estado.ts'
import { Onibus } from './Onibus.tsx'
import { Ponto } from './Ponto.tsx'

/** Estúdio de luz feito de placas coloridas. É dele que vem o brilho macio da massinha. */
function Estudio() {
  const { gl, scene } = useThree()
  useEffect(() => {
    const s = new Scene()
    s.add(new Mesh(new SphereGeometry(20, 24, 16), new MeshBasicMaterial({ color: '#d99a94', side: BackSide })))
    const painel = (cor: string, forca: number, pos: [number, number, number], tam: [number, number, number]) => {
      const p = new Mesh(new BoxGeometry(...tam), new MeshBasicMaterial({ color: new Color(cor).multiplyScalar(forca) }))
      p.position.set(...pos)
      p.lookAt(0, 0, 0)
      s.add(p)
    }
    painel('#ffeccf', 6.5, [5, 9, 10], [9, 5, 0.1])
    painel('#fff3e0', 3.2, [-3, 13, 5], [12, 5, 0.1])
    painel('#c86bd0', 2.2, [-13, 4, 1], [6, 9, 0.1])
    painel('#4a1640', 1, [0, -10, 0], [30, 30, 0.1])
    const gerador = new PMREMGenerator(gl)
    const alvo = gerador.fromScene(s, 0.035)
    scene.environment = alvo.texture
    gerador.dispose()
    return () => { scene.environment = null; alvo.dispose() }
  }, [gl, scene])
  return null
}

function Luzes() {
  const sol = useRef<DirectionalLight>(null)
  const ceu = useRef<HemisphereLight>(null)
  const cores = useMemo(() => ({ tarde: new Color('#ffe3c0'), noite: new Color('#7a6bd8') }), [])
  useFrame(({ scene }) => {
    const n = estado.noite
    scene.environmentIntensity = 0.62 - 0.45 * n
    if (sol.current) { sol.current.intensity = 2.9 - 2.4 * n; sol.current.color.lerpColors(cores.tarde, cores.noite, n) }
    if (ceu.current) ceu.current.intensity = 0.95 - 0.7 * n
  })
  return (
    <>
      <hemisphereLight ref={ceu} args={['#fff0e0', '#b0507a', 0.95]} />
      <directionalLight ref={sol} position={[0.8, 8, 9]} castShadow shadow-mapSize={[1536, 1536]}
        shadow-camera-left={-6} shadow-camera-right={6} shadow-camera-top={6} shadow-camera-bottom={-5}
        shadow-camera-near={1} shadow-camera-far={26} shadow-bias={-0.0006} shadow-normalBias={0.03} shadow-radius={4} />
    </>
  )
}

function Camera() {
  const { size, camera } = useThree()
  const q = useMemo(() => enquadrar(size.width / size.height), [size.width, size.height])
  const alvo = useRef(new Vector3())
  useFrame(() => {
    const c = camera as PerspectiveCamera
    const t = estado.entrada
    q.posicao.getPoint(t, c.position)
    c.lookAt(q.alvo.getPoint(t, alvo.current))
    const fov = q.fov + (FOV_DENTRO - q.fov) * t * t
    const x = -q.desvio * size.width * (1 - t) ** 2
    if (Math.abs(c.fov - fov) > 0.01 || (c.view?.offsetX ?? 0) !== x) {
      c.fov = fov
      if (x) c.setViewOffset(size.width, size.height, x, 0, size.width, size.height)
      else { c.clearViewOffset(); c.updateProjectionMatrix() }
    }
  }, -1)
  return null
}

function Medidor() {
  const saida = useRef<HTMLElement | null>(null)
  const s = useRef({ quadros: 0, desde: performance.now(), pior: 0, antes: performance.now() })
  useEffect(() => {
    const e = document.createElement('output')
    e.className = 'medidor'
    document.body.append(e)
    saida.current = e
    return () => e.remove()
  }, [])
  useFrame(({ gl }) => {
    const m = s.current, agora = performance.now()
    m.quadros++
    m.pior = Math.max(m.pior, agora - m.antes)
    m.antes = agora
    if (agora - m.desde < 1000) return
    if (saida.current) saida.current.textContent =
      `${Math.round((m.quadros * 1000) / (agora - m.desde))} fps, pior ${Math.round(m.pior)} ms, ${gl.info.render.calls} desenhos, ${Math.round(gl.info.render.triangles / 1000)} mil triângulos`
    Object.assign(m, { quadros: 0, desde: agora, pior: 0 })
  })
  return null
}

/** Avisa quando os materiais já compilaram e o primeiro quadro pode aparecer sem engasgo. */
function Pronta({ aoFicar }: { aoFicar: () => void }) {
  const { gl, scene, camera } = useThree()
  useEffect(() => {
    let vivo = true
    if (import.meta.env.DEV) Object.assign(window, { gl, scene, camera })
    gl.compileAsync(scene, camera).catch(() => {}).then(() => { if (vivo) aoFicar() })
    return () => { vivo = false }
  }, [gl, scene, camera, aoFicar])
  return null
}

export default function Cena({ parado, aoFicarPronta }: { parado: boolean; aoFicarPronta: () => void }) {
  return (
    <Canvas className="cena" aria-hidden dpr={[1, 2]} shadows={{ type: PCFShadowMap }} camera={{ fov: 28, near: 0.08, far: 80 }}
      gl={{ alpha: true, antialias: true, powerPreference: 'high-performance', toneMapping: NeutralToneMapping, toneMappingExposure: 1.18 }}>
      <Estudio />
      <Luzes />
      <Camera />
      <group rotation-y={VIRADA}>
        <Ponto />
        <Onibus parado={parado} />
      </group>
      <Pronta aoFicar={aoFicarPronta} />
      {new URLSearchParams(location.search).has('medir') && <Medidor />}
    </Canvas>
  )
}
