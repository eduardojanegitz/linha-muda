import { CAMINHO, CORTE, PARADA, QUADRO, RESTO } from './caminho.ts'

/** Vai pronto dentro do HTML: aparece antes do React e do 3D. As animações são só CSS. */
export const lettering = (nome: string) => `
<h1 class="lettering" aria-label="${nome}">
  <svg viewBox="${QUADRO}" aria-hidden="true">
    <defs><path id="traco" pathLength="1" d="${CAMINHO}"/><path id="resto" d="${RESTO}"/></defs>
    <g class="fundo"><use href="#resto" class="resto"/><use href="#traco" class="traco"/><circle class="parada" cx="${PARADA[0]}" cy="${PARADA[1]}" r="21"/></g>
    <g class="frente"><use href="#resto" class="resto"/><use href="#traco" class="traco"/><circle class="parada" cx="${PARADA[0]}" cy="${PARADA[1]}" r="21"/></g>
    <g class="brilho"><use href="#traco" class="traco"/></g>
    <g class="fagulha" transform="translate(${CORTE[0] + 14} ${CORTE[1] - 4})"><path d="M4 -34L12 -62M24 -26L48 -48M-14 -30L-28 -54"/></g>
  </svg>
</h1>`
