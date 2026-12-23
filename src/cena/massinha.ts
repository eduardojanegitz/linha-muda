import {
  BoxGeometry, BufferGeometry, Color, ExtrudeGeometry, Float32BufferAttribute, MeshPhysicalMaterial, Path, Shape, Vector3,
  type ColorRepresentation, type MeshPhysicalMaterialParameters,
} from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { mergeGeometries, mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

export const COR = {
  lataria: '#fff1dc', banco: '#2f5bea', corda: '#ffd43b', alerta: '#ff3b30', tinta: '#1d0a1e',
  vinho: '#7d2650', coral: '#f0604f', noite: '#2a0f2b', pneu: '#33182f',
} as const

type Trio = readonly [number, number, number]

/** Pinta e posiciona uma peça, para juntar muitas em um desenho só. */
export function peca(g: BufferGeometry, cor: ColorRepresentation, pos: Trio = [0, 0, 0], rot: Trio = [0, 0, 0], esc: Trio = [1, 1, 1]): BufferGeometry {
  const s = g.index ? g.toNonIndexed() : g.clone()
  for (const nome of Object.keys(s.attributes)) if (nome !== 'position' && nome !== 'normal') s.deleteAttribute(nome)
  s.scale(...esc).rotateX(rot[0]).rotateY(rot[1]).rotateZ(rot[2]).translate(...pos)
  const c = new Color(cor)
  const n = s.attributes.position!.count
  const cores = new Float32Array(n * 3)
  for (let i = 0; i < n; i++) c.toArray(cores, i * 3)
  s.setAttribute('color', new Float32BufferAttribute(cores, 3))
  return s
}

export const juntar = (pecas: BufferGeometry[]): BufferGeometry => mergeGeometries(pecas)

export const almofada = (x: number, y: number, z: number, raio: number, seg = 3) =>
  new RoundedBoxGeometry(x, y, z, seg, Math.min(raio, x / 2, y / 2, z / 2))

/** Caixa com malha regular, que aceita deformação sem facetar. */
export function caixaMacia(x: number, y: number, z: number, raio: number, malha: Trio, deformar: (p: Vector3) => void): BufferGeometry {
  const g = new BoxGeometry(x, y, z, ...malha)
  g.deleteAttribute('uv'); g.deleteAttribute('normal')
  const liso = mergeVertices(g, 1e-4)
  const pos = liso.attributes.position!
  const p = new Vector3(), centro = new Vector3()
  const lim = new Vector3(x / 2 - raio, y / 2 - raio, z / 2 - raio), neg = lim.clone().negate()
  for (let i = 0; i < pos.count; i++) {
    p.fromBufferAttribute(pos, i)
    centro.copy(p).clamp(neg, lim)
    p.sub(centro).normalize().multiplyScalar(raio).add(centro)
    deformar(p)
    pos.setXYZ(i, p.x, p.y, p.z)
  }
  liso.computeVertexNormals()
  liso.setAttribute('color', new Float32BufferAttribute(new Float32Array(pos.count * 3).fill(1), 3))
  return liso
}

function contorno<T extends Path>(p: T, l: number, a: number, r: number): T {
  const x = l / 2, y = a / 2
  p.moveTo(-x + r, -y).lineTo(x - r, -y).absarc(x - r, -y + r, r, -Math.PI / 2, 0, false)
  p.lineTo(x, y - r).absarc(x - r, y - r, r, 0, Math.PI / 2, false)
  p.lineTo(-x + r, y).absarc(-x + r, y - r, r, Math.PI / 2, Math.PI, false)
  p.lineTo(-x, -y + r).absarc(-x + r, -y + r, r, Math.PI, Math.PI * 1.5, false)
  return p
}

/** Placa de cantos redondos, com furo opcional. Fica no plano xy, centrada. */
export function placa(l: number, a: number, r: number, grossura: number, bordaPedida = grossura * 0.45, moldura = 0): BufferGeometry {
  // Numa moldura, a borda arredondada dos dois lados precisa caber na largura dela.
  const borda = moldura ? Math.min(bordaPedida, moldura * 0.42) : bordaPedida
  const f = contorno(new Shape(), l - borda * 2, a - borda * 2, Math.max(0.01, r - borda))
  if (moldura) f.holes.push(contorno(new Path(), l - moldura * 2 + borda * 2, a - moldura * 2 + borda * 2, Math.max(0.02, r - moldura + borda)))
  const g = new ExtrudeGeometry(f, { depth: Math.max(0.001, grossura - borda * 2), bevelSize: borda, bevelThickness: borda, bevelSegments: 3, curveSegments: 6 })
    .translate(0, 0, -(grossura - borda * 2) / 2)
  // A extrusão vem facetada. Unindo os pontos, a borda vira uma curva só.
  g.deleteAttribute('uv'); g.deleteAttribute('normal')
  const lisa = mergeVertices(g, 1e-4)
  lisa.computeVertexNormals()
  return lisa
}

const DEDOS = /* glsl */ `
  vec3 marcaDeDedo(vec3 p) {
    vec3 a = p * 2.3 + sin(p.yzx * 1.7);
    vec3 b = p.zxy * 5.1 + sin(p * 3.1);
    return cos(a.yzx) * sin(a.zxy) * 0.65 + cos(b) * sin(b.yzx) * 0.35;
  }`

/**
 * Vinil macio: brilho largo, contorno que acende e superfície levemente ondulada, como se alguém tivesse apertado.
 * `recorte` recebe GLSL que pode mudar `diffuseColor` ou descartar o ponto `vMassa`.
 */
export function massinha(opcoes: MeshPhysicalMaterialParameters & { ondas?: number; recorte?: string } = {}): MeshPhysicalMaterial {
  const { ondas = 0.06, recorte = '', ...resto } = opcoes
  const m = new MeshPhysicalMaterial({
    vertexColors: true, roughness: 0.52, clearcoat: 0.45, clearcoatRoughness: 0.38, envMapIntensity: 1, ...resto,
  })
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vMassa;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvMassa = position;')
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>\nvarying vec3 vMassa;\n${DEDOS}
        float sdf(vec2 p, vec2 c, vec2 m, float r) { vec2 q = abs(p - c) - m + r; return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r; }`)
      .replace('#include <color_fragment>', `#include <color_fragment>\n${recorte}`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        normal = normalize(normal + marcaDeDedo(vMassa) * ${ondas.toFixed(3)});`)
      .replace('#include <opaque_fragment>', `
        float contorno = pow(1.0 - saturate(dot(normal, normalize(vViewPosition))), 3.0);
        outgoingLight += diffuseColor.rgb * contorno * 0.28;
        #include <opaque_fragment>`)
  }
  m.customProgramCacheKey = () => `massinha:${ondas}:${recorte}`
  return m
}
