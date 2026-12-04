import { describe, expect, it } from 'vitest'
import { calcularProgresso } from './progress'
import type { Curriculo } from './curriculum'
import v1Json from '../data/v1.json'
import v2Json from '../data/v2.json'

// Currículo sintético com valores conhecidos, para que os esperados
// venham de um exemplo resolvido à mão, não da própria implementação.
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

describe('calcularProgresso', () => {
  it('com nenhuma Cursada, zera todas as métricas', () => {
    expect(calcularProgresso(mini, [])).toEqual({
      creditosCursados: 0,
      cargaHorariaCursada: 0,
      creditosTotais: 9,
      cargaHorariaTotal: 135,
      percentualObrigatorias: 0,
      eletivasCumpridas: 0,
    })
  })

  it('com uma obrigatória e uma eletiva Cursadas, soma só o que foi feito', () => {
    const p = calcularProgresso(mini, ['a', 'e1'])
    expect(p.creditosCursados).toBe(4)
    expect(p.cargaHorariaCursada).toBe(60)
    expect(p.percentualObrigatorias).toBeCloseTo(4 / 9)
    expect(p.eletivasCumpridas).toBe(1)
  })

  it('desmarcar reverte exatamente para o estado anterior', () => {
    const cheio = calcularProgresso(mini, ['a', 'b', 'c', 'e1', 'e2'])
    expect(cheio.percentualObrigatorias).toBe(1)
    expect(cheio.eletivasCumpridas).toBe(2)
    const aposDesmarcar = calcularProgresso(mini, ['a', 'b', 'e1'])
    expect(aposDesmarcar.creditosCursados).toBe(6)
    expect(aposDesmarcar.eletivasCumpridas).toBe(1)
  })

  it('ignora ids desconhecidos sem quebrar o cálculo', () => {
    const p = calcularProgresso(mini, ['a', 'fantasma'])
    expect(p.creditosCursados).toBe(4)
  })

  it('no currículo V1 real, os totais obrigatórios são 185 créditos e 3330 horas', () => {
    // Soma conferida à mão, período a período, do quadro de correspondências.
    const v1 = v1Json as unknown as Curriculo
    const p = calcularProgresso(v1, [])
    expect(p.creditosTotais).toBe(185)
    expect(p.cargaHorariaTotal).toBe(3330)
  })

  it('no currículo V2 real, os totais obrigatórios são 214 créditos e 3210 horas', () => {
    // Alvos das Equivalências (165 créditos) + exclusivas da V2 (49 créditos), conferidos à mão.
    const v2 = v2Json as unknown as Curriculo
    const p = calcularProgresso(v2, [])
    expect(p.creditosTotais).toBe(214)
    expect(p.cargaHorariaTotal).toBe(3210)
  })
})
