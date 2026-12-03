import { Curriculo, Disciplina } from './domain/curriculum'
import { calcularProgresso } from './domain/progress'
import v1Data from './data/v1.json'
import { useEstado, type EstadoApp } from './estado'

const v1 = v1Data as unknown as Curriculo

const TOTAL_PERIODOS = 10

type Sessao = EstadoApp['v1']

interface PropsDisciplina {
  disciplina: Disciplina
  cursada: boolean
  /** período planejado, quando presente no Plano */
  periodoPlanejado?: number
  aoAlternar: () => void
  aoReatribuir?: (periodo: number) => void
}

function CartaoDisciplina({ disciplina, cursada, periodoPlanejado, aoAlternar, aoReatribuir }: PropsDisciplina) {
  const classes = ['disciplina']
  if (cursada) classes.push('cursada')
  if (periodoPlanejado !== undefined && !cursada) classes.push('planejada')
  if (disciplina.exclusiva) classes.push('exclusiva')
  return (
    <div className={classes.join(' ')}>
      <div className="nome" onClick={aoAlternar} role="checkbox" aria-checked={cursada} tabIndex={0} onKeyDown={(e) => e.key === 'Enter' && aoAlternar()}>
        {disciplina.nome}
      </div>
      <div className="meta">
        {disciplina.creditos} créd · {disciplina.cargaHoraria}h
      </div>
      {periodoPlanejado !== undefined && !cursada && aoReatribuir && (
        <label className="seletor-plano">
          Planejar no
          <select value={periodoPlanejado} onChange={(e) => aoReatribuir(Number(e.target.value))} onClick={(e) => e.stopPropagation()}>
            {Array.from({ length: 10 }, (_, i) => i + 1).map((p) => (
              <option key={p} value={p}>
                {p}º
              </option>
            ))}
          </select>
        </label>
      )}
    </div>
  )
}

function PainelProgresso({ sessao, aoPreencher, aoZerar }: { sessao: Sessao; aoPreencher: () => void; aoZerar: () => void }) {
  const p = calcularProgresso(v1, sessao.cursadas)
  return (
    <section className="progresso" aria-label="Progresso">
      <div className="linha">
        <span>
          Obrigatórias: <strong>{p.creditosCursados}/{p.creditosTotais} créd</strong>
        </span>
        <span>
          Carga horária: <strong>{p.cargaHorariaCursada}/{p.cargaHorariaTotal}h</strong>
        </span>
        <span>
          Cumpridas: <strong>{Math.round(p.percentualObrigatorias * 100)}%</strong>
        </span>
        <span>
          Eletivas: <strong>{p.eletivasCumpridas}/{v1.vagasDeEletiva}</strong>
        </span>
      </div>
      <div className="barra">
        <div style={{ width: `${p.percentualObrigatorias * 100}%` }} />
      </div>
      <div className="acoes">
        <button type="button" onClick={aoPreencher}>
          Auto-preencher Plano
        </button>
        <button type="button" className="secundario" onClick={() => window.confirm('Zerar todas as Cursadas e o Plano?') && aoZerar()}>
          Zerar
        </button>
      </div>
    </section>
  )
}

function PlanejarV1({ sessao, aoAlternar, aoPreencher, aoReatribuir, aoZerar }: { sessao: Sessao; aoAlternar: (id: string) => void; aoPreencher: () => void; aoReatribuir: (id: string, periodo: number) => void; aoZerar: () => void }) {
  return (
    <main className="conteudo">
      <PainelProgresso sessao={sessao} aoPreencher={aoPreencher} aoZerar={aoZerar} />
      {Array.from({ length: TOTAL_PERIODOS }, (_, i) => i + 1).map((periodo) => (
        <section className="periodo" key={periodo}>
          <h2>{periodo}º período</h2>
          {v1.obrigatorias
            .filter((d) => d.periodo === periodo)
            .map((d) => (
              <CartaoDisciplina
                key={d.id}
                disciplina={d}
                cursada={sessao.cursadas.includes(d.id)}
                periodoPlanejado={sessao.plano[d.id]}
                aoAlternar={() => aoAlternar(d.id)}
                aoReatribuir={(p) => aoReatribuir(d.id, p)}
              />
            ))}
        </section>
      ))}
      <h2 className="secao-titulo">Eletivas</h2>
      <div>
        {v1.eletivas.map((d) => (
          <span
            key={d.id}
            className={`eletiva-chip${sessao.cursadas.includes(d.id) ? ' cursada' : ''}`}
            onClick={() => aoAlternar(d.id)}
            role="checkbox"
            aria-checked={sessao.cursadas.includes(d.id)}
            tabIndex={0}
            onKeyDown={(e) => e.key === 'Enter' && aoAlternar(d.id)}
          >
            {d.nome}
          </span>
        ))}
      </div>
    </main>
  )
}

export default function App() {
  const { estado, alternarCursada, preencher, reatribuir, zerar } = useEstado()
  return (
    <>
      <header className="cabecalho">
        <h1>Planejador de Período</h1>
        <p>Engenharia de Computação — IPRJ/UERJ · {v1.titulo}</p>
      </header>
      <PlanejarV1
        sessao={estado.v1}
        aoAlternar={(id) => alternarCursada('v1', id)}
        aoPreencher={() => preencher('v1', v1)}
        aoReatribuir={(id, p) => reatribuir('v1', id, p)}
        aoZerar={zerar}
      />
    </>
  )
}
