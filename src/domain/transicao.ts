import type { Curriculo, MapaDeEquivalencias } from './curriculum'
import { calcularProgresso, type Progresso } from './progress'

/**
 * Aplica as Equivalências sobre as Cursadas da V1 e devolve o conjunto de
 * ids V2 integralizados. Regras (glossário + ADR-0001):
 * - Equivalência total: cursar a origem integraliza todos os alvos;
 * - alvos compartilhados por várias origens são cumpridos por qualquer origem (OR);
 * - Disciplina sem correspondência (alvos vazios) não integraliza nada.
 */
export function aplicarEquivalencias(
  curriculoV2: Curriculo,
  equivalencias: MapaDeEquivalencias,
  cursadasV1: string[],
): Set<string> {
  const idsV2 = new Set([...curriculoV2.obrigatorias, ...curriculoV2.eletivas].map((d) => d.id))
  const integralizadas = new Set<string>()
  for (const origem of cursadasV1) {
    for (const alvo of equivalencias.origens[origem] ?? []) {
      if (idsV2.has(alvo)) integralizadas.add(alvo)
    }
  }
  return integralizadas
}

/**
 * Progresso na V2 quando o aluno vem da V1: o que conta são as Cursadas
 * da V1 projetadas pelas Equivalências — não Cursadas marcadas na V2.
 */
export function progressoV2NaTransicao(
  curriculoV2: Curriculo,
  equivalencias: MapaDeEquivalencias,
  cursadasV1: string[],
): Progresso {
  const integralizadas = [...aplicarEquivalencias(curriculoV2, equivalencias, cursadasV1)]
  return calcularProgresso(curriculoV2, integralizadas)
}
