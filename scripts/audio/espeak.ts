type Modulo = { FS: { readFile(nome: string): Uint8Array } }
type Espeak = (o: { arguments: string[]; print: (t: string) => void; printErr: (t: string) => void }) => Promise<Modulo>

/** Cada chamada é um processo novo do espeak-ng, compilado para WebAssembly. */
async function rodar(args: string[]): Promise<{ modulo: Modulo; saida: string[]; erros: string[] }> {
  const { default: espeak } = (await import('espeak-ng' as string)) as { default: Espeak }
  const saida: string[] = [], erros: string[] = []
  const modulo = await espeak({
    arguments: ['-v', 'pt-br', ...args], print: (t) => saida.push(t), printErr: (t) => erros.push(t),
  })
  return { modulo, saida, erros }
}

export async function falarComEspeak(texto: string): Promise<Uint8Array> {
  const { modulo, erros } = await rodar(['-s', '150', '-p', '62', '-w', 'fala.wav', texto])
  try {
    return modulo.FS.readFile('fala.wav')
  } catch {
    throw new Error(`O espeak-ng não gerou a fala "${texto}". ${erros.join(' ')}`)
  }
}

/** Fonemas em IPA, com `^` unindo os sons que formam um só. */
export async function fonemas(texto: string): Promise<string> {
  const { saida, erros } = await rodar(['-q', '--ipa', '--tie=^', texto])
  const ipa = saida.join(' ').trim()
  if (!ipa) throw new Error(`O espeak-ng não leu "${texto}". ${erros.join(' ')}`)
  return ipa
}
