import { useCallback, useEffect, useState } from 'react'
import { limparPlano, preencherPlano, type Plano } from './domain/plan'
import type { Curriculo } from './domain/curriculum'
import { validarEstado, estadoVazio, type EstadoApp } from './domain/estado-salvo'

export type { EstadoApp, SessaoCurriculo } from './domain/estado-salvo'

const CHAVE = 'planejador-periodo:estado:1'

function carregar(): EstadoApp {
  try {
    const bruto = localStorage.getItem(CHAVE)
    if (bruto) {
      return validarEstado(JSON.parse(bruto)) ?? estadoVazio()
    }
  } catch {
    // estado corrompido: recomeça limpo em vez de quebrar a página
  }
  return estadoVazio()
}

export function useEstado() {
  const [estado, setEstado] = useState<EstadoApp>(carregar)

  useEffect(() => {
    try {
      localStorage.setItem(CHAVE, JSON.stringify(estado))
    } catch {
      // sem storage disponível (ex.: modo privado restrito): a página segue funcionando sem salvar
    }
  }, [estado])

  const alternarCursada = useCallback((versao: 'v1' | 'v2', id: string) => {
    setEstado((atual) => {
      const sessao = atual[versao]
      const cursadas = sessao.cursadas.includes(id)
        ? sessao.cursadas.filter((c) => c !== id)
        : [...sessao.cursadas, id]
      return { ...atual, [versao]: { ...sessao, cursadas, plano: limparPlano(sessao.plano, cursadas) } }
    })
  }, [])

  const preencher = useCallback((versao: 'v1' | 'v2', curriculo: Curriculo) => {
    setEstado((atual) => {
      const sessao = atual[versao]
      const plano: Plano = preencherPlano(curriculo, sessao.cursadas)
      return { ...atual, [versao]: { ...sessao, plano } }
    })
  }, [])

  const reatribuir = useCallback((versao: 'v1' | 'v2', id: string, periodo: number) => {
    setEstado((atual) => {
      const sessao = atual[versao]
      const plano: Plano = { ...sessao.plano, [id]: periodo }
      return { ...atual, [versao]: { ...sessao, plano } }
    })
  }, [])

  const zerar = useCallback(() => {
    setEstado(estadoVazio())
  }, [])

  return { estado, alternarCursada, preencher, reatribuir, zerar, setEstado }
}
