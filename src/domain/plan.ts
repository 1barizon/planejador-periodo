import type { Curriculo } from './curriculum'

/** id da Disciplina → período planejado no Plano */
export type Plano = Record<string, number>

/**
 * Monta o Plano do zero: obrigatórias pendentes no período de oferta,
 * eletivas pendentes nas Vagas de Eletiva (em ordem de período), pulando
 * o que já foi Cursado. Ajustes manuais anteriores são descartados —
 * o botão reconstrói o rascunho de forma determinística.
 */
export function preencherPlano(curriculo: Curriculo, cursadas: string[]): Plano {
  const cursadasSet = new Set(cursadas)
  const plano: Plano = {}

  for (const d of curriculo.obrigatorias) {
    if (!cursadasSet.has(d.id) && d.periodo !== null) {
      plano[d.id] = d.periodo
    }
  }

  // Capacidade restante por período de eletiva, descontando Cursadas
  const vagasRestantes = new Map<number, number>()
  let cursadasEletivas = 0
  for (const d of curriculo.eletivas) {
    if (cursadasSet.has(d.id)) cursadasEletivas++
  }
  for (const { periodo, vagas } of curriculo.periodosDeEletiva) {
    vagasRestantes.set(periodo, vagas)
  }
  for (const periodo of curriculo.periodosDeEletiva.map((p) => p.periodo)) {
    const aFechar = Math.min(cursadasEletivas, vagasRestantes.get(periodo) ?? 0)
    cursadasEletivas -= aFechar
    vagasRestantes.set(periodo, (vagasRestantes.get(periodo) ?? 0) - aFechar)
  }

  let slot = 0
  const periodos = curriculo.periodosDeEletiva
  for (const d of curriculo.eletivas) {
    if (cursadasSet.has(d.id)) continue
    while (slot < periodos.length && (vagasRestantes.get(periodos[slot].periodo) ?? 0) === 0) {
      slot++
    }
    if (slot >= periodos.length) break
    plano[d.id] = periodos[slot].periodo
    vagasRestantes.set(periodos[slot].periodo, (vagasRestantes.get(periodos[slot].periodo) ?? 0) - 1)
  }

  return plano
}

/** Remove do Plano as disciplinas que passaram a ser Cursadas. */
export function limparPlano(plano: Plano, cursadas: string[]): Plano {
  const cursadasSet = new Set(cursadas)
  const limpo: Plano = {}
  for (const [id, periodo] of Object.entries(plano)) {
    if (!cursadasSet.has(id)) limpo[id] = periodo
  }
  return limpo
}
