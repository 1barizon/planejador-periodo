import type { Paridade } from './transicao-periodos'

export interface SessaoCurriculo {
  /** ids das Disciplinas Feitas (integralizadas) */
  cursadas: string[]
  /** ids das Disciplinas **Fazendo** (não integralizam) */
  fazendo: string[]
  /** id da Disciplina → período planejado no Plano */
  plano: Record<string, number>
}

export interface EstadoApp {
  v1: SessaoCurriculo
  v2: SessaoCurriculo
  /** paridade do Período atual na Transição; ausente até o aluno escolher */
  paridade?: Paridade
}

const sessaoVazia = (): SessaoCurriculo => ({ cursadas: [], fazendo: [], plano: {} })

export const estadoVazio = (): EstadoApp => ({ v1: sessaoVazia(), v2: sessaoVazia() })

function ehParidade(valor: unknown): valor is Paridade {
  return valor === 'par' || valor === 'impar'
}

function ehSessao(valor: unknown): valor is SessaoCurriculo {
  if (typeof valor !== 'object' || valor === null) return false
  const s = valor as Record<string, unknown>
  if (!Array.isArray(s.cursadas) || s.cursadas.some((c) => typeof c !== 'string')) return false
  if (s.fazendo !== undefined && (!Array.isArray(s.fazendo) || s.fazendo.some((c) => typeof c !== 'string'))) {
    return false
  }
  if (typeof s.plano !== 'object' || s.plano === null || Array.isArray(s.plano)) return false
  for (const [id, periodo] of Object.entries(s.plano)) {
    if (typeof id !== 'string' || typeof periodo !== 'number' || !Number.isFinite(periodo)) return false
  }
  return true
}

/**
 * Valida um valor vindo de fora (localStorage ou arquivo importado) como
 * EstadoApp. Devolve null quando a forma não confia: o chamador mantém
 * o estado atual em vez de corrompê-lo.
 */
export function validarEstado(bruto: unknown): EstadoApp | null {
  if (typeof bruto !== 'object' || bruto === null) return null
  const dados = bruto as Record<string, unknown>
  if ('v1' in dados && !ehSessao(dados.v1)) return null
  if ('v2' in dados && !ehSessao(dados.v2)) return null
  if ('paridade' in dados && dados.paridade !== undefined && !ehParidade(dados.paridade)) return null
  const estado: EstadoApp = {
    v1: ehSessao(dados.v1) ? { ...dados.v1, fazendo: dados.v1.fazendo ?? [] } : sessaoVazia(),
    v2: ehSessao(dados.v2) ? { ...dados.v2, fazendo: dados.v2.fazendo ?? [] } : sessaoVazia(),
  }
  if (ehParidade(dados.paridade)) estado.paridade = dados.paridade
  return estado
}
