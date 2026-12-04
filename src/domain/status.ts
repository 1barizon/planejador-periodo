import type { Disciplina } from './curriculum'
import { limparPlano, type Plano } from './plan'
import type { SessaoCurriculo } from './estado-salvo'

export type EstadoDePeriodo = 'restante' | 'tudo-fazendo' | 'tudo-feita'

/** Status efetivo de uma disciplina dentro de um conjunto do período. */
function statusEfetivo(id: string, feita: Set<string>, fazendoSet: Set<string>): 'fazendo' | 'feita' | 'restante' {
  if (fazendoSet.has(id)) return 'fazendo'
  if (feita.has(id)) return 'feita'
  return 'restante'
}

/** Estado agregado de um conjunto de disciplinas de um mesmo período. */
export function estadoDoPeriodo(
  disciplinas: Disciplina[],
  cursadas: string[],
  fazendo: string[],
): EstadoDePeriodo {
  const feita = new Set(cursadas)
  const fazendoSet = new Set(fazendo)
  const efetivos = disciplinas.map((d) => statusEfetivo(d.id, feita, fazendoSet))
  if (efetivos.every((s) => s === 'fazendo')) return 'tudo-fazendo'
  if (efetivos.every((s) => s === 'feita')) return 'tudo-feita'
  return 'restante'
}

/**
 * Ação em massa de período, com ciclo completo:
 * restante → tudo Fazendo; tudo Fazendo → tudo Feita; tudo Feita → tudo não feita.
 * Disciplinas fora do conjunto não são tocadas; entradas do Plano das
 * disciplinas afetadas são limpas (Fazendo e Feita têm precedência sobre o Plano).
 */
export function avancarStatusDePeriodo(
  disciplinas: Disciplina[],
  sessao: SessaoCurriculo,
): SessaoCurriculo {
  const estado = estadoDoPeriodo(disciplinas, sessao.cursadas, sessao.fazendo)
  const ids = disciplinas.map((d) => d.id)
  const idsSet = new Set(ids)

  let cursadas = sessao.cursadas
  let fazendo = sessao.fazendo

  if (estado === 'tudo-fazendo') {
    cursadas = [...sessao.cursadas, ...ids.filter((id) => !sessao.cursadas.includes(id))]
    fazendo = sessao.fazendo.filter((c) => !idsSet.has(c))
  } else if (estado === 'tudo-feita') {
    cursadas = sessao.cursadas.filter((c) => !idsSet.has(c))
    fazendo = sessao.fazendo.filter((c) => !idsSet.has(c))
  } else {
    fazendo = [...sessao.fazendo, ...ids.filter((id) => !sessao.fazendo.includes(id))]
    cursadas = sessao.cursadas.filter((c) => !idsSet.has(c))
  }

  const plano: Plano = limparPlano(sessao.plano, [...cursadas, ...fazendo])
  return { cursadas, fazendo, plano }
}
