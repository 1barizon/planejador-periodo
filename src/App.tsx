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
  planejada: boolean
  aoAlternar: () => void
}

function CartaoDisciplina({ disciplina, cursada, planejada, aoAlternar }: PropsDisciplina) {
  const classes = ['disciplina']
  if (cursada) classes.push('cursada')
  if (planejada) classes.push('planejada')
  if (disciplina.exclusiva) classes.push('exclusiva')
  return (
    <div className={classes.join(' ')} onClick={aoAlternar} role="checkbox" aria-checked={cursada} tabIndex={0} onKeyDown={(e) => e.key === 'Enter' && aoAlternar()}>
      <div className="nome">{disciplina.nome}</div>
      <div className="meta">
        {disciplina.creditos} créd · {disciplina.cargaHoraria}h
        {planejada && !cursada ? ` · planejada para o ${disciplina.periodo}º` : ''}
      </div>
    </div>
  )
}

function PainelProgresso({ sessao }: { sessao: Sessao }) {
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
    </section>
  )
}

function PlanejarV1({ sessao, aoAlternar }: { sessao: Sessao; aoAlternar: (id: string) => void }) {
  return (
    <main className="conteudo">
      <PainelProgresso sessao={sessao} />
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
                planejada={false}
                aoAlternar={() => aoAlternar(d.id)}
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
  const { estado, alternarCursada } = useEstado()
  return (
    <>
      <header className="cabecalho">
        <h1>Planejador de Período</h1>
        <p>Engenharia de Computação — IPRJ/UERJ · {v1.titulo}</p>
      </header>
      <PlanejarV1 sessao={estado.v1} aoAlternar={(id) => alternarCursada('v1', id)} />
    </>
  )
}
