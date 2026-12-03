import { describe, expect, it } from 'vitest'
import v1 from '../data/v1.json'
import v2 from '../data/v2.json'
import equivalencias from '../data/equivalencias.json'
import type { Curriculo, MapaDeEquivalencias } from './curriculum'

const V1 = v1 as unknown as Curriculo
const V2 = v2 as unknown as Curriculo
const EQ = equivalencias as unknown as MapaDeEquivalencias

describe('dados curriculares', () => {
  it('declara todas as origens V1 (obrigatórias e eletivas) no mapa de Equivalências', () => {
    const todasV1 = [...V1.obrigatorias, ...V1.eletivas].map((d) => d.id)
    for (const id of todasV1) {
      expect(EQ.origens, `falta origem para ${id}`).toHaveProperty(id)
    }
  })

  it('não declara origens que não existem na V1', () => {
    const idsV1 = new Set([...V1.obrigatorias, ...V1.eletivas].map((d) => d.id))
    for (const origem of Object.keys(EQ.origens)) {
      expect(idsV1.has(origem), `origem ${origem} não existe na V1`).toBe(true)
    }
  })

  it('só aponta alvos que existem na V2', () => {
    const idsV2 = new Set([...V2.obrigatorias, ...V2.eletivas].map((d) => d.id))
    for (const [origem, alvos] of Object.entries(EQ.origens)) {
      for (const alvo of alvos) {
        expect(idsV2.has(alvo), `alvo ${alvo} (de ${origem}) não existe na V2`).toBe(true)
      }
    }
  })

  it('não tem ids duplicados dentro de cada currículo', () => {
    for (const curriculo of [V1, V2]) {
      const ids = [...curriculo.obrigatorias, ...curriculo.eletivas].map((d) => d.id)
      expect(new Set(ids).size).toBe(ids.length)
    }
  })
})
