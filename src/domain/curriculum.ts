// Tipos do domínio — vocabulário de GLOSSARY.md

export interface Disciplina {
  /** Código IPRJ (ex.: IPRJ01-10758) ou identificador estável da V2 */
  id: string
  nome: string
  creditos: number
  cargaHoraria: number
  /** Período de oferta na grade; null para eletivas sem período fixo */
  periodo: number | null
  /** true quando a disciplina é exclusiva da V2 */
  exclusiva?: boolean
}

/** Todas as disciplinas de um currículo (obrigatórias + eletivas). */
export function todasDisciplinas(curriculo: Curriculo): Disciplina[] {
  return [...curriculo.obrigatorias, ...curriculo.eletivas]
}

export interface Curriculo {
  versao: 'V1' | 'V2'
  titulo: string
  vagasDeEletiva: number
  /** Períodos que hospedam Vagas de Eletiva, com a capacidade de cada um */
  periodosDeEletiva: { periodo: number; vagas: number }[]
  obrigatorias: Disciplina[]
  eletivas: Disciplina[]
}

/** Equivalência total: cursar a origem V1 integraliza todos os alvos V2 (OR entre origens) */
export interface MapaDeEquivalencias {
  /** id V1 → ids V2 alvo; array vazio = Disciplina sem correspondência (ADR-0001) */
  origens: Record<string, string[]>
}
