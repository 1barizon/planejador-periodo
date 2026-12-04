import { useRef } from 'react'
import { toPng } from 'html-to-image'
import { validarEstado, type EstadoApp } from './domain/estado-salvo'

function baixar(url: string, nome: string) {
  const a = document.createElement('a')
  a.href = url
  a.download = nome
  a.click()
}

async function exportarImagem() {
  const area = document.getElementById('area-exportavel')
  if (!area) return
  const png = await toPng(area, {
    backgroundColor: '#ffffff',
    pixelRatio: 2,
    // a imagem carrega só o plano: sem navegação nem barra de ações
    filter: (node) => !(node instanceof HTMLElement && (node.classList.contains('abas') || node.classList.contains('acoes-exportar'))),
  })
  const blob = await (await fetch(png)).blob()
  const arquivo = new File([blob], 'planejador-periodo.png', { type: 'image/png' })
  if (typeof navigator.share === 'function' && navigator.canShare?.({ files: [arquivo] })) {
    try {
      await navigator.share({ files: [arquivo], title: 'Meu Plano' })
      return
    } catch {
      // usuário cancelou o share: cai para o download
    }
  }
  baixar(png, arquivo.name)
}

function exportarJson(estado: EstadoApp) {
  const blob = new Blob([JSON.stringify(estado, null, 2)], { type: 'application/json' })
  baixar(URL.createObjectURL(blob), 'planejador-periodo-backup.json')
}

export function AcoesExportar({ estado, aoImportar }: { estado: EstadoApp; aoImportar: (estado: EstadoApp) => void }) {
  const inputArquivo = useRef<HTMLInputElement>(null)

  async function importar(arquivo: File) {
    try {
      const validado = validarEstado(JSON.parse(await arquivo.text()))
      if (validado) {
        aoImportar(validado)
        return
      }
    } catch {
      // JSON inválido: cai no alerta abaixo
    }
    window.alert('O arquivo não parece um backup do Planejador. O estado atual foi mantido.')
  }

  return (
    <div className="acoes-exportar">
      <button type="button" onClick={exportarImagem}>
        Exportar imagem
      </button>
      <button type="button" onClick={() => exportarJson(estado)}>
        Exportar backup
      </button>
      <button type="button" onClick={() => inputArquivo.current?.click()}>
        Importar backup
      </button>
      <input
        ref={inputArquivo}
        type="file"
        accept="application/json,.json"
        hidden
        onChange={(e) => {
          const f = e.target.files?.[0]
          if (f) void importar(f)
          e.target.value = ''
        }}
      />
    </div>
  )
}
