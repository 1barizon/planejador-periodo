import { useCallback, useEffect, useState } from 'react'

export interface SessaoCurriculo {
  /** ids das Disciplinas Cursadas */
  cursadas: string[]
  /** id da Disciplina → período planejado no Plano */
  plano: Record<string, number>
}

export interface EstadoApp {
  v1: SessaoCurriculo
  v2: SessaoCurriculo
}

const CHAVE = 'planejador-periodo:estado:1'

const vazio = (): SessaoCurriculo => ({ cursadas: [], plano: {} })

function carregar(): EstadoApp {
  try {
    const bruto = localStorage.getItem(CHAVE)
    if (bruto) {
      const dados = JSON.parse(bruto) as Partial<EstadoApp>
      return {
        v1: { ...vazio(), ...dados.v1 },
        v2: { ...vazio(), ...dados.v2 },
      }
    }
  } catch {
    // estado corrompido: recomeça limpo em vez de quebrar a página
  }
  return { v1: vazio(), v2: vazio() }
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
      return { ...atual, [versao]: { ...sessao, cursadas } }
    })
  }, [])

  const zerar = useCallback(() => {
    setEstado({ v1: vazio(), v2: vazio() })
  }, [])

  return { estado, alternarCursada, zerar, setEstado }
}
