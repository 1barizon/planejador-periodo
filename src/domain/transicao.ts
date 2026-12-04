import { Curriculo, MapaDeEquivalencias, todasDisciplinas } from './curriculum'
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
  const idsV2 = new Set(todasDisciplinas(curriculoV2).map((d) => d.id))
  const integralizadas = new Set<string>()
  for (const origem of cursadasV1) {
    for (const alvo of equivalencias.origens[origem] ?? []) {
      if (idsV2.has(alvo)) integralizadas.add(alvo)
    }
  }
  return integralizadas
}

/**
 * Aplica as Equivalências sobre as Disciplinas **Fazendo** da V1 e devolve o
 * conjunto de ids V2 alvo. Não integraliza nada — é apenas a projeção visual
 * de "estou fazendo isso agora" sobre a V2.
 */
export function aplicarEquivalenciasFazendo(
  curriculoV2: Curriculo,
  equivalencias: MapaDeEquivalencias,
  fazendoV1: string[],
): Set<string> {
  const idsV2 = new Set(todasDisciplinas(curriculoV2).map((d) => d.id))
  const alvosFazendo = new Set<string>()
  for (const origem of fazendoV1) {
    for (const alvo of equivalencias.origens[origem] ?? []) {
      if (idsV2.has(alvo)) alvosFazendo.add(alvo)
    }
  }
  return alvosFazendo
}

/**
 * Progresso na V2 quando o aluno vem da V1: o que conta são as Disciplinas
 * Feitas da V1 projetadas pelas Equivalências — Fazendo não integraliza.
 */
export function progressoV2NaTransicao(
  curriculoV2: Curriculo,
  equivalencias: MapaDeEquivalencias,
  cursadasV1: string[],
): Progresso {
  const integralizadas = [...aplicarEquivalencias(curriculoV2, equivalencias, cursadasV1)]
  return calcularProgresso(curriculoV2, integralizadas)
}
