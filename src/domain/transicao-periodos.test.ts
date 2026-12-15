import { describe, expect, it } from 'vitest'
import { periodoAtual, proximoPeriodo, origensPorAlvo } from './transicao-periodos'
import type { Curriculo, MapaDeEquivalencias } from './curriculum'

const v2: Curriculo = {
  versao: 'V2',
  titulo: 'Mini V2',
  vagasDeEletiva: 1,
  periodosDeEletiva: [{ periodo: 8, vagas: 1 }],
  obrigatorias: [
    { id: 'x', nome: 'X', creditos: 3, cargaHoraria: 45, periodo: 1 },
    { id: 'y', nome: 'Y', creditos: 2, cargaHoraria: 30, periodo: 2 },
    { id: 'z', nome: 'Z', creditos: 2, cargaHoraria: 30, periodo: 3 },
    { id: 'w', nome: 'W (exclusiva)', creditos: 2, cargaHoraria: 30, periodo: 3, exclusiva: true },
  ],
  eletivas: [{ id: 'g1', nome: 'G1', creditos: 0, cargaHoraria: 0, periodo: null }],
}

const eq: MapaDeEquivalencias = {
  origens: {
    a: ['x'],
    b: ['y'],
    c: ['z'],
    d: ['z'],
    e: ['w'],
    f: [],
    g: ['g1'],
  },
}

describe('origensPorAlvo', () => {
  it('inverte o mapa: cada alvo lista suas origens V1', () => {
    const reverso = origensPorAlvo(eq)
    expect(reverso.z).toEqual(['c', 'd'])
    expect(reverso.x).toEqual(['a'])
    expect(reverso.inexistente).toBeUndefined()
  })
})

describe('periodoAtual', () => {
  it('projeta as Fazendo da V1 na V2', () => {
    expect(periodoAtual(v2, eq, [], ['c'])).toEqual(['z'])
  })

  it('não lista o que já foi integralizado por uma Feita', () => {
    expect(periodoAtual(v2, eq, ['d'], ['a', 'c'])).toEqual(['x'])
  })

  it('vazio quando não há Fazendo', () => {
    expect(periodoAtual(v2, eq, ['a'], [])).toEqual([])
  })
})

describe('proximoPeriodo', () => {
  it('com período atual par, traz as obrigatórias ímpares pendentes, inclusive de períodos anteriores', () => {
    expect(proximoPeriodo(v2, eq, [], [], 'par')).toEqual(['x', 'z'])
  })

  it('com período atual ímpar, traz as obrigatórias pares pendentes', () => {
    expect(proximoPeriodo(v2, eq, [], [], 'impar')).toEqual(['y'])
  })

  it('exclui a V2 que está no Período atual, mesmo com outra origem ainda pendente', () => {
    expect(proximoPeriodo(v2, eq, [], ['c'], 'par')).toEqual(['x'])
  })

  it('exclui a V2 já integralizada por uma Feita', () => {
    expect(proximoPeriodo(v2, eq, ['a'], [], 'par')).toEqual(['z'])
  })

  it('exclui disciplinas exclusivas da V2', () => {
    expect(proximoPeriodo(v2, eq, [], [], 'par')).not.toContain('w')
  })

  it('exclui eletivas', () => {
    expect(proximoPeriodo(v2, eq, [], [], 'par')).not.toContain('g1')
  })

  it('não traz V2 cuja única origem é sem correspondência', () => {
    const semOrigem: MapaDeEquivalencias = { origens: { f: [] } }
    expect(proximoPeriodo(v2, semOrigem, [], [], 'par')).toEqual([])
  })
})
