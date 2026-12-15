import { Curriculo, MapaDeEquivalencias } from './curriculum'
import { aplicarEquivalencias, aplicarEquivalenciasFazendo } from './transicao'

export type Paridade = 'par' | 'impar'

const paridadeOposta: Record<Paridade, Paridade> = { par: 'impar', impar: 'par' }

/** Origens V1 de cada alvo V2 (mapa reverso das Equivalências). */
export function origensPorAlvo(equivalencias: MapaDeEquivalencias): Record<string, string[]> {
  const reverso: Record<string, string[]> = {}
  for (const [origem, alvos] of Object.entries(equivalencias.origens)) {
    for (const alvo of alvos) {
      ;(reverso[alvo] ??= []).push(origem)
    }
  }
  return reverso
}

/**
 * ids a realçar ao passar o mouse sobre `id`: ele mesmo e os correspondentes no
 * outro currículo (alvos V2 se `id` é V1; origens V1 se `id` é V2).
 */
export function vizinhosDe(id: string, equivalencias: MapaDeEquivalencias, idsV1: ReadonlySet<string>): string[] {
  const vizinhos = idsV1.has(id) ? equivalencias.origens[id] : origensPorAlvo(equivalencias)[id]
  return [id, ...(vizinhos ?? [])]
}

/** ids V2 do Período atual: projeção das Fazendo da V1, sem o que já foi integralizado. */
export function periodoAtual(
  curriculoV2: Curriculo,
  equivalencias: MapaDeEquivalencias,
  cursadasV1: string[],
  fazendoV1: string[],
): string[] {
  const integralizadas = aplicarEquivalencias(curriculoV2, equivalencias, cursadasV1)
  return [...aplicarEquivalenciasFazendo(curriculoV2, equivalencias, fazendoV1)].filter(
    (id) => !integralizadas.has(id),
  )
}

/**
 * ids V2 do Próximo período: obrigatórias de paridade oposta à do Período atual,
 * pendentes, com pelo menos uma origem V1 ainda não Feita nem Fazendo.
 */
export function proximoPeriodo(
  curriculoV2: Curriculo,
  equivalencias: MapaDeEquivalencias,
  cursadasV1: string[],
  fazendoV1: string[],
  paridadeAtual: Paridade,
): string[] {
  const integralizadas = aplicarEquivalencias(curriculoV2, equivalencias, cursadasV1)
  const noAtual = new Set(periodoAtual(curriculoV2, equivalencias, cursadasV1, fazendoV1))
  const feitas = new Set(cursadasV1)
  const fazendo = new Set(fazendoV1)
  const reverso = origensPorAlvo(equivalencias)
  const alvoParidade = paridadeOposta[paridadeAtual]

  return curriculoV2.obrigatorias
    .filter((d) => {
      if (d.exclusiva || d.periodo === null) return false
      if (paridadeDoPeriodo(d.periodo) !== alvoParidade) return false
      if (integralizadas.has(d.id) || noAtual.has(d.id)) return false
      return (reverso[d.id] ?? []).some((origem) => !feitas.has(origem) && !fazendo.has(origem))
    })
    .map((d) => d.id)
}

function paridadeDoPeriodo(periodo: number): Paridade {
  return periodo % 2 === 0 ? 'par' : 'impar'
}
