import type { Tocador } from '../audio/Tocador.ts'
import type { Marcas, Resposta } from './marcas.ts'
import { apagarSalvo, lerSalvo, salvar } from './salvo.ts'
import { avancar, viagemParada, type Efeito, type EventoViagem, type Viagem } from './viagem.ts'

const SALVAR_A_CADA = 5

/** Liga a máquina de estados ao tocador. Fora do React, para responder no mesmo instante do comando. */
export class Partida {
  viagem: Viagem = viagemParada
  private salvaEm = 0
  private parar: () => void
  private tocador: Tocador
  private marcas: Marcas
  private aoMudar: (v: Viagem, efeitos: Efeito[]) => void

  constructor(tocador: Tocador, marcas: Marcas, aoMudar: (v: Viagem, efeitos: Efeito[]) => void) {
    this.tocador = tocador
    this.marcas = marcas
    this.aoMudar = aoMudar
    this.parar = tocador.ouvir((e) => {
      if (e.tipo === 'tocou') this.receber({ tipo: 'tocou' })
      else if (e.tipo === 'pausou') this.receber({ tipo: 'pausou', posicao: tocador.posicao })
      else if (e.tipo === 'posicao') this.receber({ tipo: 'posicao', posicao: e.segundos })
      else if (e.tipo === 'comando') this.responder(e.resposta)
    })
  }

  comecar(inicio: string): Promise<void> {
    const posicao = this.marcas.inicios[inicio]
    if (posicao === undefined) throw new Error(`O início "${inicio}" não existe.`)
    apagarSalvo()
    this.receber({ tipo: 'comecou', posicao })
    return this.tocador.tocar(posicao)
  }

  /** Continua a viagem pausada agora ou a que ficou salva quando o app fechou. */
  continuar(): Promise<void> {
    if (this.viagem.fase === 'pausada') return this.tocador.tocar()
    const salva = lerSalvo(this.marcas)
    if (!salva) throw new Error('Não há viagem para continuar.')
    this.viagem = salva
    return this.tocador.tocar(salva.posicao)
  }

  responder(resposta: Resposta): void {
    this.receber({ tipo: 'comando', resposta, posicao: this.tocador.posicao })
  }

  descartar(): void {
    this.parar()
  }

  private receber(e: EventoViagem): void {
    const [viagem, efeitos] = avancar(this.viagem, e, this.marcas)
    this.viagem = viagem
    for (const f of efeitos) {
      if (f.tipo === 'irPara') this.tocador.irPara(f.posicao)
      else if (f.tipo === 'pausar') this.tocador.pausar()
      else if (f.tipo === 'salvar') this.guardar()
    }
    // Se o iOS encerrar o app no meio, perde-se no máximo alguns segundos.
    if (viagem.fase === 'tocando' && Math.abs(viagem.posicao - this.salvaEm) >= SALVAR_A_CADA) this.guardar()
    this.aoMudar(viagem, efeitos)
  }

  private guardar(): void {
    this.salvaEm = this.viagem.posicao
    salvar(this.marcas, this.viagem)
  }
}
