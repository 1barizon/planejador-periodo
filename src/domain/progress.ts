import type { Curriculo } from './curriculum'

export interface Progresso {
  creditosCursados: number
  cargaHorariaCursada: number
  creditosTotais: number
  cargaHorariaTotal: number
  /** fração de 0 a 1 das obrigatórias, medida em créditos */
  percentualObrigatorias: number
  /** quantas Vagas de Eletiva estão preenchidas */
  eletivasCumpridas: number
}

/**
 * Calcula o Progresso de um currículo dado o conjunto de Cursadas.
 * Eletivas têm créditos/hora não informados no quadro de correspondências,
 * então a sua integralização é contada por Vaga de Eletiva, não por horas.
 */
export function calcularProgresso(curriculo: Curriculo, cursadas: string[]): Progresso {
  const cursadasSet = new Set(cursadas)
  let creditosCursados = 0
  let cargaHorariaCursada = 0
  let creditosTotais = 0
  let cargaHorariaTotal = 0

  for (const d of curriculo.obrigatorias) {
    creditosTotais += d.creditos
    cargaHorariaTotal += d.cargaHoraria
    if (cursadasSet.has(d.id)) {
      creditosCursados += d.creditos
      cargaHorariaCursada += d.cargaHoraria
    }
  }

  const eletivasCumpridas = curriculo.eletivas.filter((d) => cursadasSet.has(d.id)).length

  return {
    creditosCursados,
    cargaHorariaCursada,
    creditosTotais,
    cargaHorariaTotal,
    percentualObrigatorias: creditosTotais > 0 ? creditosCursados / creditosTotais : 0,
    eletivasCumpridas,
  }
}
