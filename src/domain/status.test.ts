import { describe, expect, it } from 'vitest'
import { avancarStatusDePeriodo, estadoDoPeriodo } from './status'

import { mini } from './mini'
import type { SessaoCurriculo } from './estado-salvo'

const periodo1 = mini.obrigatorias.filter((d) => d.periodo === 1) // [a]
const eletivasMini = mini.eletivas // e1, e2 (sem período fixo)

const sessao = (cursadas: string[], fazendo: string[], plano: SessaoCurriculo['plano'] = {}): SessaoCurriculo => ({
  cursadas,
  fazendo,
  plano,
})

describe('estadoDoPeriodo', () => {
  it('nada marcado → restante', () => {
    expect(estadoDoPeriodo(periodo1, [], [])).toBe('restante')
  })

  it('tudo Fazendo → tudo-fazendo; Fazendo vence quando está em ambos os conjuntos', () => {
    expect(estadoDoPeriodo(periodo1, [], ['a'])).toBe('tudo-fazendo')
    expect(estadoDoPeriodo(periodo1, ['a'], ['a'])).toBe('tudo-fazendo')
  })

  it('tudo Feita (e nada Fazendo) → tudo-feita', () => {
    expect(estadoDoPeriodo(periodo1, ['a'], [])).toBe('tudo-feita')
  })

  it('misto (Feita + não feita) → restante: o próximo clique unifica em Fazendo', () => {
    const misto = [mini.obrigatorias[1], mini.obrigatorias[2]] // b (P2), c (P3)
    expect(estadoDoPeriodo(misto, ['b'], [])).toBe('restante')
  })
})

describe('avancarStatusDePeriodo', () => {
  it('1º clique: período restante inteiro vira Fazendo', () => {
    const s = avancarStatusDePeriodo(periodo1, sessao([], []))
    expect(s.fazendo).toEqual(['a'])
    expect(s.cursadas).toEqual([])
  })

  it('2º clique: período Fazendo inteiro vira Feita', () => {
    const s = avancarStatusDePeriodo(periodo1, sessao([], ['a']))
    expect(s.cursadas).toEqual(['a'])
    expect(s.fazendo).toEqual([])
  })

  it('3º clique: período Feita reseta para não feita', () => {
    const s = avancarStatusDePeriodo(periodo1, sessao(['a'], []))
    expect(s.cursadas).toEqual([])
    expect(s.fazendo).toEqual([])
  })

  it('período misto (Feita + não feita): 1º clique unifica em Fazendo', () => {
    const misto = [mini.obrigatorias[1], mini.obrigatorias[2]] // b (P2), c (P3)
    const s = avancarStatusDePeriodo(misto, sessao(['b'], []))
    expect(s.fazendo).toEqual(['b', 'c'])
    expect(s.cursadas).toEqual([])
  })

  it('ações em massa alcançam também as eletivas do período informado', () => {
    const s = avancarStatusDePeriodo([...periodo1, ...eletivasMini], sessao([], []))
    expect(s.fazendo).toEqual(['a', 'e1', 'e2'])
  })

  it('marcar o período como Feita limpa entradas do Plano dessas disciplinas', () => {
    const s = avancarStatusDePeriodo(periodo1, sessao([], ['a'], { a: 1, b: 2 }))
    expect(s.cursadas).toEqual(['a'])
    expect(s.plano).toEqual({ b: 2 })
  })

  it('marcar o período como Fazendo também limpa o Plano dessas disciplinas', () => {
    const s = avancarStatusDePeriodo(periodo1, sessao([], [], { a: 1 }))
    expect(s.fazendo).toEqual(['a'])
    expect(s.plano).toEqual({})
  })

  it('desmarcar o período não toca disciplinas fora dele', () => {
    const s = avancarStatusDePeriodo(periodo1, sessao(['a', 'b'], ['c']))
    expect(s.cursadas).toEqual(['b'])
    expect(s.fazendo).toEqual(['c'])
  })
})
