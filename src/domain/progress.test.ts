import { describe, expect, it } from 'vitest'
import { calcularProgresso } from './progress'
import { mini } from './mini'
import type { Curriculo } from './curriculum'
import v1Json from '../data/v1.json'
import v2Json from '../data/v2.json'

describe('calcularProgresso', () => {
  it('com nenhuma Cursada, zera todas as métricas', () => {
    expect(calcularProgresso(mini, [])).toEqual({
      creditosCursados: 0,
      cargaHorariaCursada: 0,
      obrigatoriasCursadas: 0,
      obrigatoriasTotais: 3,
      creditosFazendo: 0,
      cargaHorariaFazendo: 0,
      creditosTotais: 9,
      cargaHorariaTotal: 135,
      fracaoObrigatorias: 0,
      eletivasCumpridas: 0,
      eletivasFazendo: 0,
    })
  })

  it('com uma obrigatória e uma eletiva Cursadas, soma só o que foi feito', () => {
    const p = calcularProgresso(mini, ['a', 'e1'])
    expect(p.creditosCursados).toBe(4)
    expect(p.cargaHorariaCursada).toBe(60)
    expect(p.fracaoObrigatorias).toBeCloseTo(4 / 9)
    expect(p.eletivasCumpridas).toBe(1)
    expect(p.obrigatoriasCursadas).toBe(1)
    expect(p.obrigatoriasTotais).toBe(3)
  })

  it('desmarcar reverte exatamente para o estado anterior', () => {
    const cheio = calcularProgresso(mini, ['a', 'b', 'c', 'e1', 'e2'])
    expect(cheio.fracaoObrigatorias).toBe(1)
    expect(cheio.eletivasCumpridas).toBe(2)
    expect(cheio.obrigatoriasCursadas).toBe(3)
    const aposDesmarcar = calcularProgresso(mini, ['a', 'b', 'e1'])
    expect(aposDesmarcar.creditosCursados).toBe(6)
    expect(aposDesmarcar.eletivasCumpridas).toBe(1)
    expect(aposDesmarcar.obrigatoriasCursadas).toBe(2)
    expect(aposDesmarcar.obrigatoriasTotais).toBe(3)
  })

  it('ignora ids desconhecidos sem quebrar o cálculo', () => {
    const p = calcularProgresso(mini, ['a', 'fantasma'])
    expect(p.creditosCursados).toBe(4)
    expect(p.obrigatoriasCursadas).toBe(1)
    expect(p.obrigatoriasTotais).toBe(3)
  })

  it('Fazendo aparece em métricas separadas e não soma no cumprido', () => {
    const p = calcularProgresso(mini, [], ['a', 'e1'])
    expect(p.creditosCursados).toBe(0)
    expect(p.creditosFazendo).toBe(4)
    expect(p.cargaHorariaFazendo).toBe(60)
    expect(p.eletivasFazendo).toBe(1)
    expect(p.fracaoObrigatorias).toBe(0)
    expect(p.obrigatoriasCursadas).toBe(0)
  })

  it('Fazendo e Feita não se misturam: cada uma na sua linha', () => {
    const p = calcularProgresso(mini, ['b'], ['a'])
    expect(p.creditosCursados).toBe(2)
    expect(p.creditosFazendo).toBe(4)
    expect(p.fracaoObrigatorias).toBeCloseTo(2 / 9)
  })

  it('no currículo V1 real, os totais obrigatórios são 185 créditos, 3330 horas e 47 Disciplinas', () => {
    // Soma conferida à mão, período a período, do quadro de correspondências.
    const v1 = v1Json as unknown as Curriculo
    const p = calcularProgresso(v1, [])
    expect(p.creditosTotais).toBe(185)
    expect(p.cargaHorariaTotal).toBe(3330)
    expect(p.obrigatoriasTotais).toBe(47)
  })

  it('no currículo V2 real, os totais obrigatórios são 214 créditos, 3210 horas e 55 Disciplinas', () => {
    // Alvos das Equivalências (165 créditos) + exclusivas da V2 (49 créditos), conferidos à mão.
    const v2 = v2Json as unknown as Curriculo
    const p = calcularProgresso(v2, [])
    expect(p.creditosTotais).toBe(214)
    expect(p.cargaHorariaTotal).toBe(3210)
    expect(p.obrigatoriasTotais).toBe(55)
  })
})
