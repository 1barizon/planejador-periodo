import type { Curriculo } from './curriculum'

export interface Progresso {
  creditosCursados: number
  cargaHorariaCursada: number
  /** quantas Disciplinas obrigatórias estão Cursadas, contadas por quantidade */
  obrigatoriasCursadas: number
  /** total de Disciplinas obrigatórias do currículo */
  obrigatoriasTotais: number
  /** créditos/ch das Disciplinas **Fazendo** (visíveis, mas não integralizadas) */
  creditosFazendo: number
  cargaHorariaFazendo: number
  creditosTotais: number
  cargaHorariaTotal: number
  /** fração de 0 a 1 das obrigatórias, medida em créditos */
  fracaoObrigatorias: number
  /** quantas Vagas de Eletiva estão preenchidas */
  eletivasCumpridas: number
  /** eletivas **Fazendo** (não consomem Vaga de Eletiva) */
  eletivasFazendo: number
}

/**
 * Calcula o Progresso de um currículo dado o conjunto de Cursadas (Feitas) e,
 * opcionalmente, o de Disciplinas **Fazendo** — que aparecem em métricas
 * separadas e não integralizam nada.
 * Eletivas têm créditos/hora não informados no quadro de correspondências,
 * então a sua integralização é contada por Vaga de Eletiva, não por horas.
 */
export function calcularProgresso(curriculo: Curriculo, cursadas: string[], fazendo: string[] = []): Progresso {
  const cursadasSet = new Set(cursadas)
  const fazendoSet = new Set(fazendo.filter((id) => !cursadasSet.has(id)))
  let creditosCursados = 0
  let cargaHorariaCursada = 0
  let creditosFazendo = 0
  let cargaHorariaFazendo = 0
  let creditosTotais = 0
  let cargaHorariaTotal = 0
  let obrigatoriasCursadas = 0
  const obrigatoriasTotais = curriculo.obrigatorias.length

  for (const d of curriculo.obrigatorias) {
    creditosTotais += d.creditos
    cargaHorariaTotal += d.cargaHoraria
    if (cursadasSet.has(d.id)) {
      creditosCursados += d.creditos
      cargaHorariaCursada += d.cargaHoraria
      obrigatoriasCursadas += 1
    } else if (fazendoSet.has(d.id)) {
      creditosFazendo += d.creditos
      cargaHorariaFazendo += d.cargaHoraria
    }
  }

  const eletivasCumpridas = curriculo.eletivas.filter((d) => cursadasSet.has(d.id)).length
  const eletivasFazendo = curriculo.eletivas.filter((d) => fazendoSet.has(d.id)).length

  return {
    creditosCursados,
    cargaHorariaCursada,
    obrigatoriasCursadas,
    obrigatoriasTotais,
    creditosFazendo,
    cargaHorariaFazendo,
    creditosTotais,
    cargaHorariaTotal,
    fracaoObrigatorias: creditosTotais > 0 ? creditosCursados / creditosTotais : 0,
    eletivasCumpridas,
    eletivasFazendo,
  }
}
