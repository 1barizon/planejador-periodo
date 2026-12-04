import { useState } from 'react'
import { Curriculo, Disciplina, MapaDeEquivalencias, todasDisciplinas } from './domain/curriculum'
import { calcularProgresso, type Progresso } from './domain/progress'
import { aplicarEquivalencias, progressoV2NaTransicao } from './domain/transicao'
import v1Data from './data/v1.json'
import v2Data from './data/v2.json'
import equivalenciasData from './data/equivalencias.json'
import { useEstado, type EstadoApp } from './estado'
import { AcoesExportar } from './exportar'

const v1 = v1Data as unknown as Curriculo
const v2 = v2Data as unknown as Curriculo
const equivalencias = equivalenciasData as unknown as MapaDeEquivalencias

const CURRICULOS: Record<'v1' | 'v2', Curriculo> = { v1, v2 }

const TOTAL_PERIODOS = 10

type Versao = 'v1' | 'v2' | 'transicao'
type Sessao = EstadoApp['v1']
type Plano = Sessao['plano']

interface PropsDisciplina {
  disciplina: Disciplina
  cursada: boolean
  /** período planejado, quando presente no Plano */
  periodoPlanejado?: number
  /** períodos oferecidos no seletor de reatribuição */
  periodosDoSeletor: number[]
  aoAlternar: () => void
  aoReatribuir?: (periodo: number) => void
}

function CartaoDisciplina({ disciplina, cursada, periodoPlanejado, periodosDoSeletor, aoAlternar, aoReatribuir }: PropsDisciplina) {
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
            {periodosDoSeletor.map((p) => (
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

function ExibicaoProgresso({ progresso, vagasDeEletiva, nota }: { progresso: Progresso; vagasDeEletiva: number; nota?: string }) {
  return (
    <>
      <div className="linha">
        <span>
          Obrigatórias: <strong>{progresso.creditosCursados}/{progresso.creditosTotais} créd</strong>
        </span>
        <span>
          Carga horária: <strong>{progresso.cargaHorariaCursada}/{progresso.cargaHorariaTotal}h</strong>
        </span>
        <span>
          Cumpridas: <strong>{Math.round(progresso.fracaoObrigatorias * 100)}%</strong>
        </span>
        <span>
          Eletivas: <strong>{progresso.eletivasCumpridas}/{vagasDeEletiva}</strong>
        </span>
      </div>
      <div className="barra">
        <div style={{ width: `${progresso.fracaoObrigatorias * 100}%` }} />
      </div>
      {nota && <p className="nota">{nota}</p>}
    </>
  )
}

/**
 * Grade de períodos de um currículo: obrigatórias na coluna do período de
 * oferta; eletivas pendentes aparecem como cartões âmbar na coluna em que
 * estão planejadas (as demais ficam nos chips abaixo da grade).
 */
function GradeCurricular({
  curriculo,
  cursadas,
  plano,
  aoAlternar,
  aoReatribuir,
  periodosDeEletiva,
}: {
  curriculo: Curriculo
  cursadas: string[]
  plano: Plano
  aoAlternar: (id: string) => void
  aoReatribuir?: (id: string, periodo: number) => void
  /** períodos válidos para o seletor de eletivas; omitido = sem planejamento de eletivas */
  periodosDeEletiva?: number[]
}) {
  const cursadasSet = new Set(cursadas)
  const eletivasPlanejadas = periodosDeEletiva
    ? curriculo.eletivas.filter((d) => !cursadasSet.has(d.id) && plano[d.id] !== undefined)
    : []

  return (
    <div className="grid-periodos">
      {Array.from({ length: TOTAL_PERIODOS }, (_, i) => i + 1).map((periodo) => (
        <section className="periodo" key={periodo}>
          <h2>{periodo}º período</h2>
          {curriculo.obrigatorias
            .filter((d) => d.periodo === periodo)
            .map((d) => (
              <CartaoDisciplina
                key={d.id}
                disciplina={d}
                cursada={cursadasSet.has(d.id)}
                periodoPlanejado={plano[d.id]}
                periodosDoSeletor={Array.from({ length: TOTAL_PERIODOS }, (_, i) => i + 1)}
                aoAlternar={() => aoAlternar(d.id)}
                aoReatribuir={aoReatribuir && ((p) => aoReatribuir(d.id, p))}
              />
            ))}
          {eletivasPlanejadas
            .filter((d) => plano[d.id] === periodo)
            .map((d) => (
              <CartaoDisciplina
                key={d.id}
                disciplina={d}
                cursada={false}
                periodoPlanejado={plano[d.id]}
                periodosDoSeletor={periodosDeEletiva ?? []}
                aoAlternar={() => aoAlternar(d.id)}
                aoReatribuir={aoReatribuir && ((p) => aoReatribuir(d.id, p))}
              />
            ))}
        </section>
      ))}
    </div>
  )
}

function ChipsEletivas({ curriculo, cursadas, aoAlternar, ocultarIds }: { curriculo: Curriculo; cursadas: string[]; aoAlternar: (id: string) => void; ocultarIds?: Set<string> }) {
  return (
    <div>
      {curriculo.eletivas.map((d) =>
        ocultarIds?.has(d.id) ? null : (
          <span
            key={d.id}
            className={`eletiva-chip${cursadas.includes(d.id) ? ' cursada' : ''}`}
            onClick={() => aoAlternar(d.id)}
            role="checkbox"
            aria-checked={cursadas.includes(d.id)}
            tabIndex={0}
            onKeyDown={(e) => e.key === 'Enter' && aoAlternar(d.id)}
          >
            {d.nome}
          </span>
        ),
      )}
    </div>
  )
}

function PainelProgresso({ curriculo, sessao, aoPreencher, aoZerar }: { curriculo: Curriculo; sessao: Sessao; aoPreencher: () => void; aoZerar: () => void }) {
  const progresso = calcularProgresso(curriculo, sessao.cursadas)
  return (
    <section className="progresso" aria-label="Progresso">
      <ExibicaoProgresso progresso={progresso} vagasDeEletiva={curriculo.vagasDeEletiva} />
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
  const cursadasSet = new Set(sessao.cursadas)
  // eletivas pendentes que estão no Plano viram cartões âmbar na grade;
  // as demais ficam nos chips para poderem ser cursadas
  const eletivasPlanejadas = new Set(
    curriculo.eletivas.filter((d) => !cursadasSet.has(d.id) && sessao.plano[d.id] !== undefined).map((d) => d.id),
  )
  return (
    <main className="conteudo">
      <PainelProgresso curriculo={curriculo} sessao={sessao} aoPreencher={aoPreencher} aoZerar={aoZerar} />
      <GradeCurricular
        curriculo={curriculo}
        cursadas={sessao.cursadas}
        plano={sessao.plano}
        aoAlternar={aoAlternar}
        aoReatribuir={aoReatribuir}
        periodosDeEletiva={curriculo.periodosDeEletiva.map((p) => p.periodo)}
      />
      <h2 className="secao-titulo">Eletivas</h2>
      <ChipsEletivas curriculo={curriculo} cursadas={sessao.cursadas} aoAlternar={aoAlternar} ocultarIds={eletivasPlanejadas} />
      <p className="nota">Eletivas planejadas aparecem como cartões âmbar no período escolhido; clique no nome para marcar como Cursada.</p>
    </main>
  )
}

function TransicaoView({ sessaoV1, aoAlternarV1, aoZerar }: { sessaoV1: Sessao; aoAlternarV1: (id: string) => void; aoZerar: () => void }) {
  const cursadasV1 = sessaoV1.cursadas
  const integralizadas = aplicarEquivalencias(v2, equivalencias, cursadasV1)
  const progresso = progressoV2NaTransicao(v2, equivalencias, cursadasV1)

  const idsV1 = new Map(todasDisciplinas(v1).map((d) => [d.id, d.nome]))
  const semCorrespondencia = cursadasV1.filter((id) => (equivalencias.origens[id] ?? []).length === 0 && idsV1.has(id))

  const pendentes = v2.obrigatorias.filter((d) => !integralizadas.has(d.id))
  const vagasRestantes = v2.vagasDeEletiva - progresso.eletivasCumpridas

  return (
    <main className="conteudo">
      <section className="progresso" aria-label="Progresso na V2">
        <ExibicaoProgresso
          progresso={progresso}
          vagasDeEletiva={v2.vagasDeEletiva}
          nota="Marque as Cursadas na V1 abaixo; a V2 reflete em tempo real via Equivalências."
        />
        <div className="acoes">
          <button type="button" className="secundario" onClick={() => window.confirm('Zerar todas as Cursadas e o Plano?') && aoZerar()}>
            Zerar
          </button>
        </div>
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
        <GradeCurricular curriculo={v1} cursadas={cursadasV1} plano={{}} aoAlternar={aoAlternarV1} />
        <h2 className="secao-titulo">Eletivas V1</h2>
        <ChipsEletivas curriculo={v1} cursadas={cursadasV1} aoAlternar={aoAlternarV1} />
      </section>

      <section className="bloco-transicao">
        <h2 className="secao-titulo">Como a V2 fica</h2>
        <GradeCurricular curriculo={v2} cursadas={[...integralizadas]} plano={{}} aoAlternar={() => {}} />
        <h2 className="secao-titulo">Eletivas V2</h2>
        <ChipsEletivas curriculo={v2} cursadas={[...integralizadas]} aoAlternar={() => {}} />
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
}

function Abas({ aba, aoTrocar }: AbasProps) {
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
  const { estado, alternarCursada, preencher, reatribuir, zerar, setEstado } = useEstado()
  const [aba, setAba] = useState<Versao>('v1')
  const titulo =
    aba === 'transicao' ? `${v1.titulo} → ${v2.titulo}` : (aba === 'v1' ? v1.titulo : v2.titulo)

  return (
    <div id="area-exportavel">
      <header className="cabecalho">
        <h1>Planejador de Período</h1>
        <p>Engenharia de Computação — IPRJ/UERJ · {titulo}</p>
      </header>
      <Abas aba={aba} aoTrocar={setAba} />
      {aba === 'transicao' ? (
        <TransicaoView sessaoV1={estado.v1} aoAlternarV1={(id) => alternarCursada('v1', id)} aoZerar={zerar} />
      ) : (
        <Planejador
          key={aba}
          curriculo={CURRICULOS[aba]}
          sessao={estado[aba]}
          aoAlternar={(id) => alternarCursada(aba, id)}
          aoPreencher={() => preencher(aba, CURRICULOS[aba])}
          aoReatribuir={(id, p) => reatribuir(aba, id, p)}
          aoZerar={zerar}
        />
      )}
      <AcoesExportar estado={estado} aoImportar={setEstado} />
    </div>
  )
}
