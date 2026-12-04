import { useState } from 'react'
import { Curriculo, Disciplina, MapaDeEquivalencias } from './domain/curriculum'
import { calcularProgresso } from './domain/progress'
import { aplicarEquivalencias, progressoV2NaTransicao } from './domain/transicao'
import v1Data from './data/v1.json'
import v2Data from './data/v2.json'
import equivalenciasData from './data/equivalencias.json'
import { useEstado, type EstadoApp } from './estado'

const v1 = v1Data as unknown as Curriculo
const v2 = v2Data as unknown as Curriculo
const equivalencias = equivalenciasData as unknown as MapaDeEquivalencias

const TOTAL_PERIODOS = 10

type Versao = 'v1' | 'v2' | 'transicao'
type Sessao = EstadoApp['v1']

interface PropsDisciplina {
  disciplina: Disciplina
  cursada: boolean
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
            {Array.from({ length: TOTAL_PERIODOS }, (_, i) => i + 1).map((p) => (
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

function PainelProgresso({ curriculo, sessao, aoPreencher, aoZerar }: { curriculo: Curriculo; sessao: Sessao; aoPreencher: () => void; aoZerar: () => void }) {
  const p = calcularProgresso(curriculo, sessao.cursadas)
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
          Eletivas: <strong>{p.eletivasCumpridas}/{curriculo.vagasDeEletiva}</strong>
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

function Planejador({
  curriculo,
  sessao,
  aoAlternar,
  aoPreencher,
  aoReatribuir,
  aoZerar,
}: {
  curriculo: Curriculo
  sessao: Sessao
  aoAlternar: (id: string) => void
  aoPreencher: () => void
  aoReatribuir: (id: string, periodo: number) => void
  aoZerar: () => void
}) {
  return (
    <main className="conteudo">
      <PainelProgresso curriculo={curriculo} sessao={sessao} aoPreencher={aoPreencher} aoZerar={aoZerar} />
      {Array.from({ length: TOTAL_PERIODOS }, (_, i) => i + 1).map((periodo) => (
        <section className="periodo" key={periodo}>
          <h2>{periodo}º período</h2>
          {curriculo.obrigatorias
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
        {curriculo.eletivas.map((d) => (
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

function TransicaoView({ sessaoV1, aoAlternarV1 }: { sessaoV1: Sessao; aoAlternarV1: (id: string) => void }) {
  const cursadasV1 = sessaoV1.cursadas
  const integralizadas = aplicarEquivalencias(v2, equivalencias, cursadasV1)
  const progresso = progressoV2NaTransicao(v2, equivalencias, cursadasV1)

  const idsV1 = new Map([...v1.obrigatorias, ...v1.eletivas].map((d) => [d.id, d.nome]))
  const semCorrespondencia = cursadasV1.filter((id) => (equivalencias.origens[id] ?? []).length === 0 && idsV1.has(id))

  const pendentes = v2.obrigatorias.filter((d) => !integralizadas.has(d.id))
  const vagasRestantes = v2.vagasDeEletiva - progresso.eletivasCumpridas

  return (
    <main className="conteudo">
      <section className="progresso" aria-label="Progresso na V2">
        <div className="linha">
          <span>
            Integralizado na V2: <strong>{progresso.creditosCursados}/{progresso.creditosTotais} créd</strong>
          </span>
          <span>
            Carga horária: <strong>{progresso.cargaHorariaCursada}/{progresso.cargaHorariaTotal}h</strong>
          </span>
          <span>
            Cumpridas: <strong>{Math.round(progresso.percentualObrigatorias * 100)}%</strong>
          </span>
          <span>
            Eletivas: <strong>{progresso.eletivasCumpridas}/{v2.vagasDeEletiva}</strong>
          </span>
        </div>
        <div className="barra">
          <div style={{ width: `${progresso.percentualObrigatorias * 100}%` }} />
        </div>
        <p className="nota">Marque as Cursadas na grade da V1 abaixo; a grade da V2 reflete em tempo real via Equivalências.</p>
      </section>

      {semCorrespondencia.length > 0 && (
        <section className="aviso">
          <h3>Disciplinas sem correspondência — não integralizam nada na V2</h3>
          <p>
            Conforme o quadro de correspondências, estas disciplinas cursadas na V1 não têm Equivalência na V2 e não geram
            integralização (ADR-0001). Em caso de dúvida, procure a coordenação.
          </p>
          <ul>
            {semCorrespondencia.map((id) => (
              <li key={id}>{idsV1.get(id)}</li>
            ))}
          </ul>
        </section>
      )}

      <section className="bloco-transicao">
        <h2 className="secao-titulo">Sua V1</h2>
        <div className="grid-periodos">
          {Array.from({ length: TOTAL_PERIODOS }, (_, i) => i + 1).map((periodo) => (
            <section className="periodo" key={periodo}>
              <h2>{periodo}º período</h2>
              {v1.obrigatorias
                .filter((d) => d.periodo === periodo)
                .map((d) => (
                  <CartaoDisciplina
                    key={d.id}
                    disciplina={d}
                    cursada={cursadasV1.includes(d.id)}
                    aoAlternar={() => aoAlternarV1(d.id)}
                  />
                ))}
            </section>
          ))}
        </div>
        <h2 className="secao-titulo">Eletivas V1</h2>
        <div>
          {v1.eletivas.map((d) => (
            <span
              key={d.id}
              className={`eletiva-chip${cursadasV1.includes(d.id) ? ' cursada' : ''}`}
              onClick={() => aoAlternarV1(d.id)}
              role="checkbox"
              aria-checked={cursadasV1.includes(d.id)}
              tabIndex={0}
              onKeyDown={(e) => e.key === 'Enter' && aoAlternarV1(d.id)}
            >
              {d.nome}
            </span>
          ))}
        </div>
      </section>

      <section className="bloco-transicao">
        <h2 className="secao-titulo">Como a V2 fica</h2>
        <div className="grid-periodos">
          {Array.from({ length: TOTAL_PERIODOS }, (_, i) => i + 1).map((periodo) => (
            <section className="periodo" key={periodo}>
              <h2>{periodo}º período</h2>
              {v2.obrigatorias
                .filter((d) => d.periodo === periodo)
                .map((d) => (
                  <CartaoDisciplina
                    key={d.id}
                    disciplina={d}
                    cursada={integralizadas.has(d.id)}
                    aoAlternar={() => {}}
                  />
                ))}
            </section>
          ))}
        </div>
      </section>

      <section className="pendencias">
        <h2 className="secao-titulo">O que falta na V2</h2>
        <p className="nota">
          {pendentes.length} obrigatória(s) pendente(s) e {Math.max(0, vagasRestantes)} Vaga(s) de Eletiva restante(s).
        </p>
        <ul>
          {pendentes.map((d) => (
            <li key={d.id}>
              {d.nome} <span className="meta">({d.periodo}º · {d.creditos} créd · {d.cargaHoraria}h{d.exclusiva ? ' · exclusiva da V2' : ''})</span>
            </li>
          ))}
        </ul>
      </section>
    </main>
  )
}

interface AbasProps {
  aba: Versao
  aoTrocar: (aba: Versao) => void
}function Abas({ aba, aoTrocar }: AbasProps) {
  return (
    <nav className="abas" aria-label="Currículo">
      <button type="button" className={aba === 'v1' ? 'ativa' : ''} onClick={() => aoTrocar('v1')}>
        Planejar V1
      </button>
      <button type="button" className={aba === 'v2' ? 'ativa' : ''} onClick={() => aoTrocar('v2')}>
        Planejar V2
      </button>
      <button type="button" className={aba === 'transicao' ? 'ativa' : ''} onClick={() => aoTrocar('transicao')}>
        Planejar Transição
      </button>
    </nav>
  )
}

export default function App() {
  const { estado, alternarCursada, preencher, reatribuir, zerar } = useEstado()
  const [aba, setAba] = useState<Versao>('v1')

  if (aba === 'transicao') {
    return (
      <>
        <header className="cabecalho">
          <h1>Planejador de Período</h1>
          <p>Engenharia de Computação — IPRJ/UERJ · {v1.titulo} → {v2.titulo}</p>
        </header>
        <Abas aba={aba} aoTrocar={setAba} />
        <TransicaoView sessaoV1={estado.v1} aoAlternarV1={(id) => alternarCursada('v1', id)} />
      </>
    )
  }

  const curriculo = aba === 'v1' ? v1 : v2
  const sessao = estado[aba]

  return (
    <>
      <header className="cabecalho">
        <h1>Planejador de Período</h1>
        <p>Engenharia de Computação — IPRJ/UERJ · {curriculo.titulo}</p>
      </header>
      <Abas aba={aba} aoTrocar={setAba} />
      <Planejador
        key={aba}
        curriculo={curriculo}
        sessao={sessao}
        aoAlternar={(id) => alternarCursada(aba, id)}
        aoPreencher={() => preencher(aba, curriculo)}
        aoReatribuir={(id, p) => reatribuir(aba, id, p)}
        aoZerar={zerar}
      />
    </>
  )
}
