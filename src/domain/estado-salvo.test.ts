import { describe, expect, it } from 'vitest'
import { validarEstado, estadoVazio } from './estado-salvo'
import type { EstadoApp } from './estado-salvo'

describe('validarEstado', () => {
  it('aceita um estado válido com Cursadas e Plano', () => {
    const estado: EstadoApp = {
      v1: { cursadas: ['IPRJ01-07575'], plano: { 'IPRJ01-10759': 2 } },
      v2: { cursadas: ['calculo-1'], plano: {} },
    }
    expect(validarEstado(JSON.parse(JSON.stringify(estado)))).toEqual(estado)
  })

  it('aceita o estado vazio', () => {
    expect(validarEstado(estadoVazio())).toEqual(estadoVazio())
  })

  it('completa sessões ausentes com o estado vazio', () => {
    expect(validarEstado({ v1: { cursadas: ['a'], plano: {} } })).toEqual({
      v1: { cursadas: ['a'], plano: {} },
      v2: { cursadas: [], plano: {} },
    })
  })

  it('rejeita lixo sem forma de estado', () => {
    expect(validarEstado(null)).toBeNull()
    expect(validarEstado('não sou estado')).toBeNull()
    expect(validarEstado(42)).toBeNull()
    expect(validarEstado({ v1: 7 })).toBeNull()
  })

  it('rejeita sessões com campos de tipo errado', () => {
    expect(validarEstado({ v1: { cursadas: 'a', plano: {} } })).toBeNull()
    expect(validarEstado({ v1: { cursadas: [], plano: [] } })).toBeNull()
    expect(validarEstado({ v1: { cursadas: [42], plano: {} } })).toBeNull()
    expect(validarEstado({ v1: { cursadas: [], plano: { a: 'x' } } })).toBeNull()
    expect(validarEstado({ v1: { cursadas: [], plano: { a: NaN } } })).toBeNull()
  })
})
