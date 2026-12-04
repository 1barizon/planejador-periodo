import { describe, expect, it } from 'vitest'
import { aplicarEquivalencias, aplicarEquivalenciasFazendo, progressoV2NaTransicao } from './transicao'
import type { Curriculo, MapaDeEquivalencias } from './curriculum'

const v2Mini: Curriculo = {
  versao: 'V2',
  titulo: 'Mini V2',
  vagasDeEletiva: 2,
  periodosDeEletiva: [{ periodo: 8, vagas: 2 }],
  obrigatorias: [
    { id: 'x', nome: 'X', creditos: 3, cargaHoraria: 45, periodo: 1 },
    { id: 'y', nome: 'Y', creditos: 2, cargaHoraria: 30, periodo: 2 },
    { id: 'z', nome: 'Z', creditos: 2, cargaHoraria: 30, periodo: 2 },
    { id: 't', nome: 'T (virou obrigatória)', creditos: 2, cargaHoraria: 30, periodo: 3, exclusiva: true },
  ],
  eletivas: [
    { id: 'g1', nome: 'G1', creditos: 0, cargaHoraria: 0, periodo: null },
    { id: 'g2', nome: 'G2', creditos: 0, cargaHoraria: 0, periodo: null },
  ],
}

const eq: MapaDeEquivalencias = {
  origens: {
    // 1→2
    a: ['x', 'y'],
    // 2→1: duas origens V1 para o mesmo alvo V2
    b1: ['z'],
    b2: ['z'],
    // sem correspondência
    d: [],
    // eletiva V1 → eletiva V2
    f1: ['g1'],
    // eletiva V1 → obrigatória V2 (ex-Sistemas Distribuídos)
    f2: ['t'],
    f3: ['g2'],
  },
}

const v1MiniIds = {
  umaQueAbreDuas: 'a',
  parA: 'b1',
  parB: 'b2',
  semCorrespondencia: 'd',
  eletiva: 'f1',
  eletivaQueVirouObrigatoria: 'f2',
  outraEletiva: 'f3',
}

describe('aplicarEquivalencias', () => {
  it('Equivalência 1→2 integraliza todos os alvos de uma vez', () => {
    expect(aplicarEquivalencias(v2Mini, eq, [v1MiniIds.umaQueAbreDuas])).toEqual(new Set(['x', 'y']))
  })

  it('alvos cumpridos por OR: qualquer origem do par cumpre o alvo', () => {
    expect(aplicarEquivalencias(v2Mini, eq, [v1MiniIds.parA])).toEqual(new Set(['z']))
    expect(aplicarEquivalencias(v2Mini, eq, [v1MiniIds.parB])).toEqual(new Set(['z']))
    expect(aplicarEquivalencias(v2Mini, eq, [v1MiniIds.parA, v1MiniIds.parB])).toEqual(new Set(['z']))
  })

  it('Disciplina sem correspondência não integraliza nada (ADR-0001)', () => {
    expect(aplicarEquivalencias(v2Mini, eq, [v1MiniIds.semCorrespondencia])).toEqual(new Set())
  })

  it('desmarcar a Cursada reverte o reflexo', () => {
    expect(aplicarEquivalencias(v2Mini, eq, [v1MiniIds.umaQueAbreDuas, v1MiniIds.parA])).toEqual(new Set(['x', 'y', 'z']))
    expect(aplicarEquivalencias(v2Mini, eq, [v1MiniIds.parA])).toEqual(new Set(['z']))
  })

  it('alvos de Disciplina Fazendo aparecem como Fazendo na V2, sem integralizar', () => {
    expect(aplicarEquivalenciasFazendo(v2Mini, eq, [v1MiniIds.umaQueAbreDuas])).toEqual(new Set(['x', 'y']))
    // Fazendo não integraliza: o Progresso só recebe Feitas, e aqui não há nenhuma
    expect(progressoV2NaTransicao(v2Mini, eq, []).creditosCursados).toBe(0)
  })
})

describe('progressoV2NaTransicao', () => {
  it('conta créditos das integralizadas e as eletivas V2 preenchidas', () => {
    const p = progressoV2NaTransicao(v2Mini, eq, [v1MiniIds.umaQueAbreDuas, v1MiniIds.eletiva])
    expect(p.creditosCursados).toBe(5) // x (3) + y (2); g1 não soma créditos
    expect(p.eletivasCumpridas).toBe(1) // g1 consome uma Vaga de Eletiva
  })

  it('eletiva V1 que virou obrigatória na V2 cumpre a obrigatória sem consumir Vaga de Eletiva', () => {
    const p = progressoV2NaTransicao(v2Mini, eq, [v1MiniIds.eletivaQueVirouObrigatoria])
    expect(p.creditosCursados).toBe(2) // t
    expect(p.eletivasCumpridas).toBe(0)
  })

  it('sem correspondência não altera o Progresso na V2', () => {
    const p = progressoV2NaTransicao(v2Mini, eq, [v1MiniIds.semCorrespondencia])
    expect(p.creditosCursados).toBe(0)
    expect(p.eletivasCumpridas).toBe(0)
  })
})
