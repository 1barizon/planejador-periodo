import { useCallback, useEffect, useState } from 'react'
import { limparPlano, preencherPlano, type Plano } from './domain/plan'
import { avancarStatusDePeriodo } from './domain/status'
import type { Curriculo, Disciplina } from './domain/curriculum'
import { validarEstado, estadoVazio, type EstadoApp } from './domain/estado-salvo'
import type { Paridade } from './domain/transicao-periodos'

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
      const feita = sessao.cursadas.includes(id)
      const cursadas = feita ? sessao.cursadas.filter((c) => c !== id) : [...sessao.cursadas, id]
      const fazendo = feita ? sessao.fazendo : sessao.fazendo.filter((c) => c !== id)
      return { ...atual, [versao]: { ...sessao, cursadas, fazendo, plano: limparPlano(sessao.plano, cursadas.concat(fazendo)) } }
    })
  }, [])

  /** Ciclo da bolinha: não feita → Fazendo → Feita → não feita */
  const ciclarStatus = useCallback((versao: 'v1' | 'v2', id: string) => {
    setEstado((atual) => {
      const sessao = atual[versao]
      let cursadas = sessao.cursadas
      let fazendo = sessao.fazendo
      if (sessao.fazendo.includes(id)) {
        cursadas = [...cursadas, id]
        fazendo = fazendo.filter((c) => c !== id)
      } else if (sessao.cursadas.includes(id)) {
        cursadas = cursadas.filter((c) => c !== id)
      } else {
        fazendo = [...fazendo, id]
      }
      return { ...atual, [versao]: { ...sessao, cursadas, fazendo, plano: limparPlano(sessao.plano, cursadas.concat(fazendo)) } }
    })
  }, [])

  /** Ação em massa do botão de período (ciclo completo, testado no domínio) */
  const avancarPeriodo = useCallback((versao: 'v1' | 'v2', disciplinas: Disciplina[]) => {
    setEstado((atual) => ({ ...atual, [versao]: avancarStatusDePeriodo(disciplinas, atual[versao]) }))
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

  const definirParidade = useCallback((paridade: Paridade | undefined) => {
    setEstado((atual) => {
      if (paridade !== undefined) return { ...atual, paridade }
      const { paridade: _semEscolha, ...resto } = atual
      return resto
    })
  }, [])

  const zerar = useCallback(() => {
    setEstado(estadoVazio())
  }, [])

  return { estado, alternarCursada, ciclarStatus, avancarPeriodo, preencher, reatribuir, definirParidade, zerar, setEstado }
}
