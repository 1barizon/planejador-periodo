import { Curriculo, Disciplina } from './domain/curriculum'
import v1Data from './data/v1.json'

const v1 = v1Data as unknown as Curriculo

const TOTAL_PERIODOS = 10

function GradePeriodo({ periodo, disciplinas }: { periodo: number; disciplinas: Disciplina[] }) {
  return (
    <section className="periodo">
      <h2>{periodo}º período</h2>
      {disciplinas.map((d) => (
        <div key={d.id} className="disciplina">
          <div className="nome">{d.nome}</div>
          <div className="meta">
            {d.creditos} créd · {d.cargaHoraria}h
          </div>
        </div>
      ))}
    </section>
  )
}

function PlanejarV1({ curriculo }: { curriculo: Curriculo }) {
  return (
    <main className="conteudo">
      {Array.from({ length: TOTAL_PERIODOS }, (_, i) => i + 1).map((p) => (
        <GradePeriodo
          key={p}
          periodo={p}
          disciplinas={curriculo.obrigatorias.filter((d) => d.periodo === p)}
        />
      ))}
      <h2 className="secao-titulo">Eletivas</h2>
      <ul className="lista-eletivas">
        {curriculo.eletivas.map((d) => (
          <li key={d.id}>{d.nome}</li>
        ))}
      </ul>
    </main>
  )
}

export default function App() {
  return (
    <>
      <header className="cabecalho">
        <h1>Planejador de Período</h1>
        <p>Engenharia de Computação — IPRJ/UERJ · {v1.titulo}</p>
      </header>
      <PlanejarV1 curriculo={v1} />
    </>
  )
}
