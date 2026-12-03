import { describe, expect, it } from 'vitest'
import { preencherPlano, limparPlano } from './plan'
import type { Curriculo } from './curriculum'

const mini: Curriculo = {
  versao: 'V1',
  titulo: 'Mini',
  vagasDeEletiva: 3,
  periodosDeEletiva: [{ periodo: 6, vagas: 3 }],
  obrigatorias: [
    { id: 'a', nome: 'A', creditos: 4, cargaHoraria: 60, periodo: 1 },
    { id: 'b', nome: 'B', creditos: 2, cargaHoraria: 30, periodo: 2 },
    { id: 'c', nome: 'C', creditos: 3, cargaHoraria: 45, periodo: 3 },
  ],
  eletivas: [
    { id: 'e1', nome: 'E1', creditos: 0, cargaHoraria: 0, periodo: null },
    { id: 'e2', nome: 'E2', creditos: 0, cargaHoraria: 0, periodo: null },
  ],
}

describe('preencherPlano', () => {
  it('com nada Cursado, aloca obrigatórias no período de oferta e eletivas nas vagas', () => {
    expect(preencherPlano(mini, [])).toEqual({ a: 1, b: 2, c: 3, e1: 6, e2: 6 })
  })

  it('não planeja o que já está Cursado', () => {
    expect(preencherPlano(mini, ['b'])).toEqual({ a: 1, c: 3, e1: 6, e2: 6 })
  })

  it('respeita a capacidade das Vagas de Eletiva', () => {
    const curriculo: Curriculo = {
      ...mini,
      periodosDeEletiva: [{ periodo: 6, vagas: 1 }, { periodo: 7, vagas: 1 }],
      eletivas: mini.eletivas.concat([{ id: 'e3', nome: 'E3', creditos: 0, cargaHoraria: 0, periodo: null }]),
    }
    // 2 vagas para 3 eletivas pendentes: e3 fica sem vaga e não entra no Plano
    expect(preencherPlano(curriculo, [])).toEqual({ a: 1, b: 2, c: 3, e1: 6, e2: 7 })
  })

  it('não aloca eletiva em período sem vaga', () => {
    const curriculo: Curriculo = {
      ...mini,
      vagasDeEletiva: 1,
      periodosDeEletiva: [{ periodo: 6, vagas: 1 }],
    }
    expect(preencherPlano(curriculo, [])).toEqual({ a: 1, b: 2, c: 3, e1: 6 })
  })

  it('cursadas consomem Vagas de Eletiva antes do Plano', () => {
    const curriculo: Curriculo = {
      ...mini,
      periodosDeEletiva: [{ periodo: 6, vagas: 1 }, { periodo: 7, vagas: 1 }],
      eletivas: mini.eletivas.concat([{ id: 'e3', nome: 'E3', creditos: 0, cargaHoraria: 0, periodo: null }]),
    }
    expect(preencherPlano(curriculo, ['e1'])).toEqual({ a: 1, b: 2, c: 3, e2: 7 })
  })
})

describe('limparPlano', () => {
  it('remove do Plano o que passou a ser Cursada', () => {
    expect(limparPlano({ a: 1, b: 2, e1: 6 }, ['b'])).toEqual({ a: 1, e1: 6 })
  })

  it('mantém o Plano intacto quando nada mudou', () => {
    expect(limparPlano({ a: 1 }, ['b'])).toEqual({ a: 1 })
  })
})
