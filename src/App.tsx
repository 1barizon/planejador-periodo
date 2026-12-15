import { createContext, useCallback, useContext, useMemo, useState } from 'react'
import { Curriculo, Disciplina, MapaDeEquivalencias, todasDisciplinas } from './domain/curriculum'
import { calcularProgresso, type Progresso } from './domain/progress'
import { aplicarEquivalencias, aplicarEquivalenciasFazendo, progressoV2NaTransicao } from './domain/transicao'
import { estadoDoPeriodo, type EstadoDePeriodo } from './domain/status'
import { origensPorAlvo, periodoAtual, proximoPeriodo, vizinhosDe, type Paridade } from './domain/transicao-periodos'
import v1Data from './data/v1.json'
import v2Data from './data/v2.json'
import equivalenciasData from './data/equivalencias.json'
import { useEstado, type EstadoApp } from './estado'
import { AcoesExportar } from './exportar'

const v1 = v1Data as unknown as Curriculo
const v2 = v2Data as unknown as Curriculo
const equivalencias = equivalenciasData as unknown as MapaDeEquivalencias
const origensV2 = origensPorAlvo(equivalencias)
const nomesV1 = new Map(todasDisciplinas(v1).map((d) => [d.id, d.nome]))
const idsV1 = new Set(nomesV1.keys())

interface Realce {
  destacados: Set<string>
  definirRealce: (id: string | null) => void
}

const RealceContext = createContext<Realce>({ destacados: new Set(), definirRealce: () => {} })

const CURRICULOS: Record<'v1' | 'v2', Curriculo> = { v1, v2 }

const TOTAL_PERIODOS = 10

type Versao = 'v1' | 'v2' | 'transicao'
type Sessao = EstadoApp['v1']


interface PropsDisciplina {
  disciplina: Disciplina
  status: 'feita' | 'fazendo' | 'nenhuma'
  /** período planejado no Plano, quando presente */
  periodoPlanejado?: number
  /** períodos oferecidos no seletor de reatribuição */
  periodosDoSeletor: number[]
  aoCiclar: () => void
  aoAlternarFeita: () => void
  aoReatribuir?: (periodo: number) => void
}

function CartaoDisciplina({ disciplina, status, periodoPlanejado, periodosDoSeletor, aoCiclar, aoAlternarFeita, aoReatribuir }: PropsDisciplina) {
  const { destacados, definirRealce } = useContext(RealceContext)
  const classes = ['disciplina']
  if (status === 'feita') classes.push('cursada')
  if (status === 'fazendo') classes.push('fazendo')
  if (periodoPlanejado !== undefined && status === 'nenhuma') classes.push('planejada')
  if (disciplina.exclusiva) classes.push('exclusiva')
  if (destacados.has(disciplina.id)) classes.push('realcado')
  return (
    <div
      className={classes.join(' ')}
      onMouseEnter={() => definirRealce(disciplina.id)}
      onMouseLeave={() => definirRealce(null)}
    >
      <div className="linha-disciplina">
        <span
          className={`bolinha ${status}`}
          onClick={aoCiclar}
          role="button"
          aria-label={`Ciclar status: ${status === 'nenhuma' ? 'não feita' : status}`}
          title="Clique: não feita → fazendo → feita"
          tabIndex={0}
          onKeyDown={(e) => e.key === 'Enter' && aoCiclar()}
        />
        <div
          className="nome"
          onClick={aoAlternarFeita}
          role="checkbox"
          aria-checked={status === 'feita'}
          tabIndex={0}
          onKeyDown={(e) => e.key === 'Enter' && aoAlternarFeita()}
        >
          {disciplina.nome}
        </div>
      </div>
      <div className="meta">
        {disciplina.creditos} créd · {disciplina.cargaHoraria}h
      </div>
      {periodoPlanejado !== undefined && status === 'nenhuma' && aoReatribuir && (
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
          Obrigatórias Cursadas: <strong>{progresso.obrigatoriasCursadas}/{progresso.obrigatoriasTotais} Disciplinas</strong>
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
        {progresso.creditosFazendo > 0 && (
          <span className="fazendo-info">
            Fazendo: <strong>{progresso.creditosFazendo} créd · {progresso.cargaHorariaFazendo}h</strong>
          </span>
        )}
        {progresso.eletivasFazendo > 0 && (
          <span className="fazendo-info">
            Fazendo (eletivas): <strong>{progresso.eletivasFazendo}</strong>
          </span>
        )}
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
 * estão planejadas (as demais ficam nos chips abaixo da grade). Cada período
 * tem o botão de ação em massa (1 clique Fazendo, 2 Feita, 3 reset).
 */
function GradeCurricular({
  curriculo,
  sessao,
  aoCiclar,
  aoAlternarFeita,
  aoReatribuir,
  aoAvancarPeriodo,
  periodosDeEletiva,
}: {
  curriculo: Curriculo
  sessao: Sessao
  aoCiclar: (id: string) => void
  aoAlternarFeita: (id: string) => void
  aoReatribuir?: (id: string, periodo: number) => void
  aoAvancarPeriodo?: (disciplinas: Disciplina[]) => void
  /** períodos válidos para o seletor de eletivas; omitido = sem planejamento de eletivas */
  periodosDeEletiva?: number[]
}) {
  const fazendo = new Set(sessao.fazendo ?? [])
  const cursadas = new Set(sessao.cursadas)
  const statusDe = (id: string): 'feita' | 'fazendo' | 'nenhuma' =>
    fazendo.has(id) ? 'fazendo' : cursadas.has(id) ? 'feita' : 'nenhuma'
  const eletivasPlanejadas = periodosDeEletiva
    ? curriculo.eletivas.filter((d) => statusDe(d.id) === 'nenhuma' && sessao.plano[d.id] !== undefined)
    : []

  return (
    <div className="grid-periodos">
      {Array.from({ length: TOTAL_PERIODOS }, (_, i) => i + 1).map((periodo) => {
        const doPeriodo = curriculo.obrigatorias.filter((d) => d.periodo === periodo)
        const comEletivas = periodosDeEletiva
          ? doPeriodo.concat(eletivasPlanejadas.filter((d) => sessao.plano[d.id] === periodo))
          : doPeriodo
        const estado = estadoDoPeriodo(comEletivas, sessao.cursadas, sessao.fazendo ?? [])
        const rotacao: Record<EstadoDePeriodo, string> = {
          restante: 'Marcar período: fazendo',
          'tudo-fazendo': 'Marcar período: feita',
          'tudo-feita': 'Desmarcar período',
        }
        return (
          <section className="periodo" key={periodo}>
            <h2>
              {periodo}º período
              {aoAvancarPeriodo && comEletivas.length > 0 && (
                <button
                  type="button"
                  className="botao-periodo"
                  onClick={() => aoAvancarPeriodo(comEletivas)}
                  title="1º clique: tudo fazendo · 2º: tudo feita · 3º: desmarcar"
                >
                  {rotacao[estado]}
                </button>
              )}
            </h2>
            {doPeriodo.map((d) => (
              <CartaoDisciplina
                key={d.id}
                disciplina={d}
                status={statusDe(d.id)}
                periodoPlanejado={sessao.plano[d.id]}
                periodosDoSeletor={Array.from({ length: TOTAL_PERIODOS }, (_, i) => i + 1)}
                aoCiclar={() => aoCiclar(d.id)}
                aoAlternarFeita={() => aoAlternarFeita(d.id)}
                aoReatribuir={aoReatribuir && ((p) => aoReatribuir(d.id, p))}
              />
            ))}
            {eletivasPlanejadas
              .filter((d) => sessao.plano[d.id] === periodo)
              .map((d) => (
                <CartaoDisciplina
                  key={d.id}
                  disciplina={d}
                  status="nenhuma"
                  periodoPlanejado={sessao.plano[d.id]}
                  periodosDoSeletor={periodosDeEletiva ?? []}
                  aoCiclar={() => aoCiclar(d.id)}
                  aoAlternarFeita={() => aoAlternarFeita(d.id)}
                  aoReatribuir={aoReatribuir && ((p) => aoReatribuir(d.id, p))}
                />
              ))}
          </section>
        )
      })}
    </div>
  )
}

function ChipsEletivas({ curriculo, sessao, aoCiclar, aoAlternarFeita, ocultarIds }: { curriculo: Curriculo; sessao: Sessao; aoCiclar: (id: string) => void; aoAlternarFeita: (id: string) => void; ocultarIds?: Set<string> }) {
  const fazendo = new Set(sessao.fazendo ?? [])
  const cursadas = new Set(sessao.cursadas)
  const { destacados, definirRealce } = useContext(RealceContext)
  const eletivasCursadas = curriculo.eletivas.filter((d) => cursadas.has(d.id)).length
  return (
    <div className="caixa-eletivas">
      <div className="cabecalho-eletivas">
        Vagas de Eletiva: <strong>{eletivasCursadas}/{curriculo.vagasDeEletiva}</strong>
      </div>
      <div className="corpo-eletivas">
        {curriculo.eletivas.map((d) =>
          ocultarIds?.has(d.id) ? null : (
            <span
              key={d.id}
              className={`eletiva-chip${fazendo.has(d.id) ? ' fazendo' : cursadas.has(d.id) ? ' cursada' : ''}${destacados.has(d.id) ? ' realcado' : ''}`}
              onMouseEnter={() => definirRealce(d.id)}
              onMouseLeave={() => definirRealce(null)}
              onClick={() => aoAlternarFeita(d.id)}
              role="checkbox"
              aria-checked={cursadas.has(d.id)}
              tabIndex={0}
              onKeyDown={(e) => e.key === 'Enter' && aoAlternarFeita(d.id)}
              onDoubleClick={() => aoCiclar(d.id)}
              title="Clique: marcar Feita · duplo clique: ciclar status"
            >
              {d.nome}
            </span>
          ),
        )}
      </div>
    </div>
  )
}

function PainelProgresso({ curriculo, sessao, aoPreencher, aoZerar }: { curriculo: Curriculo; sessao: Sessao; aoPreencher: () => void; aoZerar: () => void }) {
  const progresso = calcularProgresso(curriculo, sessao.cursadas, sessao.fazendo ?? [])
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
  aoCiclar,
  aoAlternarFeita,
  aoAvancarPeriodo,
  aoPreencher,
  aoReatribuir,
  aoZerar,
}: {
  curriculo: Curriculo
  sessao: Sessao
  aoCiclar: (id: string) => void
  aoAlternarFeita: (id: string) => void
  aoAvancarPeriodo: (disciplinas: Disciplina[]) => void
  aoPreencher: () => void
  aoReatribuir: (id: string, periodo: number) => void
  aoZerar: () => void
}) {
  const fazendo = new Set(sessao.fazendo ?? [])
  // eletivas pendentes que estão no Plano ou Fazendo viram cartões na grade;
  // as demais ficam nos chips para poderem ser cursadas
  const eletivasNaGrade = new Set(
    curriculo.eletivas
      .filter((d) => !sessao.cursadas.includes(d.id) && (sessao.plano[d.id] !== undefined || fazendo.has(d.id)))
      .map((d) => d.id),
  )
  return (
    <main className="conteudo">
      <PainelProgresso curriculo={curriculo} sessao={sessao} aoPreencher={aoPreencher} aoZerar={aoZerar} />
      <GradeCurricular
        curriculo={curriculo}
        sessao={sessao}
        aoCiclar={aoCiclar}
        aoAlternarFeita={aoAlternarFeita}
        aoAvancarPeriodo={aoAvancarPeriodo}
        aoReatribuir={aoReatribuir}
        periodosDeEletiva={curriculo.periodosDeEletiva.map((p) => p.periodo)}
      />
      <h2 className="secao-titulo">Eletivas</h2>
      <ChipsEletivas curriculo={curriculo} sessao={sessao} aoCiclar={aoCiclar} aoAlternarFeita={aoAlternarFeita} ocultarIds={eletivasNaGrade} />
      <p className="nota">Clique no chip para marcar Feita; duplo clique cicla o status. Eletivas planejadas aparecem como cartões âmbar no período escolhido.</p>
    </main>
  )
}

function ItensDoQuadro({ ids, cursadasV1 }: { ids: string[]; cursadasV1: string[] }) {
  const porId = new Map(todasDisciplinas(v2).map((d) => [d.id, d]))
  const feitas = new Set(cursadasV1)
  return (
    <ul className="itens-periodo">
      {ids.map((id) => {
        const d = porId.get(id)
        if (!d) return null
        const nomes = (origensV2[id] ?? []).filter((o) => !feitas.has(o)).map((o) => nomesV1.get(o)).filter((n): n is string => Boolean(n))
        return (
          <li key={id}>
            {d.nome} <span className="meta">({d.periodo}º · {d.creditos} créd · {d.cargaHoraria}h)</span>
            {nomes.length > 0 && <span className="origem"> · origem: {nomes.join(' ou ')}</span>}
          </li>
        )
      })}
    </ul>
  )
}

function TransicaoView({
  sessaoV1,
  paridade,
  aoDefinirParidade,
  aoCiclarV1,
  aoAlternarFeitaV1,
  aoAvancarPeriodoV1,
  aoZerar,
}: {
  sessaoV1: Sessao
  paridade?: Paridade
  aoDefinirParidade: (paridade: Paridade | undefined) => void
  aoCiclarV1: (id: string) => void
  aoAlternarFeitaV1: (id: string) => void
  aoAvancarPeriodoV1: (disciplinas: Disciplina[]) => void
  aoZerar: () => void
}) {
  const cursadasV1 = sessaoV1.cursadas
  const fazendoV1 = sessaoV1.fazendo ?? []
  const integralizadas = aplicarEquivalencias(v2, equivalencias, cursadasV1)
  const fazendoNaV2 = aplicarEquivalenciasFazendo(v2, equivalencias, fazendoV1)
  const progresso = progressoV2NaTransicao(v2, equivalencias, cursadasV1)
  const progressoFazendoV2 = calcularProgresso(v2, [...integralizadas], [...fazendoNaV2])

  const atual = periodoAtual(v2, equivalencias, cursadasV1, fazendoV1)
  const proximo = paridade ? proximoPeriodo(v2, equivalencias, cursadasV1, fazendoV1, paridade) : []
  const paridadeDoProximo = paridade === 'par' ? 'ímpar' : 'par'

  const [hover, setHover] = useState<string | null>(null)
  const definirRealce = useCallback((id: string | null) => {
    if (id !== null && !window.matchMedia('(hover: hover)').matches) return
    setHover(id)
  }, [])
  const contextoRealce = useMemo<Realce>(
    () => ({
      destacados: new Set(hover ? vizinhosDe(hover, equivalencias, idsV1) : []),
      definirRealce,
    }),
    [hover, definirRealce],
  )
  const semCorrespondencia = [...cursadasV1, ...fazendoV1].filter(
    (id) => (equivalencias.origens[id] ?? []).length === 0 && idsV1.has(id),
  )

  const pendentes = v2.obrigatorias.filter((d) => !integralizadas.has(d.id) && !fazendoNaV2.has(d.id))
  const vagasRestantes = v2.vagasDeEletiva - progresso.eletivasCumpridas

  const sessaoV2Projetada: Sessao = {
    cursadas: [...integralizadas],
    fazendo: [...fazendoNaV2],
    plano: {},
  }

  return (
    <RealceContext.Provider value={contextoRealce}>
      <main className="conteudo">
        <section className="progresso" aria-label="Progresso na V2">
          <ExibicaoProgresso
            progresso={progresso}
            vagasDeEletiva={v2.vagasDeEletiva}
            nota="Marque as Cursadas na V1 abaixo; a V2 reflete em tempo real via Equivalências."
          />
          {progressoFazendoV2.creditosFazendo > 0 && (
            <p className="nota fazendo-info">
              Fazendo na V1 (projeta {progressoFazendoV2.creditosFazendo} créd na V2, mas não integraliza ainda).
            </p>
          )}
          <div className="acoes">
            <button type="button" className="secundario" onClick={() => window.confirm('Zerar todas as Cursadas e o Plano?') && aoZerar()}>
              Zerar
            </button>
          </div>
        </section>

        <section className="periodos-transicao" aria-label="Período atual e próximo período">
          <div className="bloco-periodo">
            <h2 className="secao-titulo">Período atual</h2>
            {atual.length > 0 ? (
              <ItensDoQuadro ids={atual} cursadasV1={cursadasV1} />
            ) : (
              <p className="nota">Nenhuma disciplina Fazendo na V1.</p>
            )}
          </div>

          <div className="bloco-periodo">
            <h2 className="secao-titulo">Próximo período{paridade && ` (${paridadeDoProximo})`}</h2>
            <label className="seletor-paridade">
              O período atual é
              <select
                value={paridade ?? ''}
                onChange={(e) => aoDefinirParidade(e.target.value === '' ? undefined : (e.target.value as Paridade))}
              >
                <option value="">escolha</option>
                <option value="par">par</option>
                <option value="impar">ímpar</option>
              </select>
            </label>
            {!paridade && <p className="nota">Informe se o período atual é par ou ímpar para ver o próximo período.</p>}
            {paridade && proximo.length === 0 && <p className="nota">Nenhuma disciplina pendente para o próximo período.</p>}
            {paridade && proximo.length > 0 && <ItensDoQuadro ids={proximo} cursadasV1={cursadasV1} />}
          </div>
        </section>

        {semCorrespondencia.length > 0 && (
          <section className="aviso">
            <h3>Disciplinas sem correspondência — não integralizam nada na V2</h3>
            <p>
              Conforme o quadro de correspondências, estas disciplinas da V1 não têm Equivalência na V2 e não geram
              integralização (ADR-0001). Em caso de dúvida, procure a coordenação.
            </p>
            <ul>
              {semCorrespondencia.map((id) => (
                <li key={id}>{nomesV1.get(id)}</li>
              ))}
            </ul>
          </section>
        )}

        <div className="colunas-comparacao">
          <section className="bloco-transicao">
            <h2 className="secao-titulo">Sua V1</h2>
            <GradeCurricular
              curriculo={v1}
              sessao={sessaoV1}
              aoCiclar={aoCiclarV1}
              aoAlternarFeita={aoAlternarFeitaV1}
              aoAvancarPeriodo={aoAvancarPeriodoV1}
            />
            <h2 className="secao-titulo">Eletivas V1</h2>
            <ChipsEletivas curriculo={v1} sessao={sessaoV1} aoCiclar={aoCiclarV1} aoAlternarFeita={aoAlternarFeitaV1} />
          </section>

          <section className="bloco-transicao">
            <h2 className="secao-titulo">Como a V2 fica</h2>
            <GradeCurricular curriculo={v2} sessao={sessaoV2Projetada} aoCiclar={() => {}} aoAlternarFeita={() => {}} />
            <h2 className="secao-titulo">Eletivas V2</h2>
            <ChipsEletivas curriculo={v2} sessao={sessaoV2Projetada} aoCiclar={() => {}} aoAlternarFeita={() => {}} />
          </section>
        </div>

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
    </RealceContext.Provider>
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
  const { estado, alternarCursada, ciclarStatus, avancarPeriodo, preencher, reatribuir, definirParidade, zerar, setEstado } = useEstado()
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
        <TransicaoView
          sessaoV1={estado.v1}
          paridade={estado.paridade}
          aoDefinirParidade={definirParidade}
          aoCiclarV1={(id) => ciclarStatus('v1', id)}
          aoAlternarFeitaV1={(id) => alternarCursada('v1', id)}
          aoAvancarPeriodoV1={(ds) => avancarPeriodo('v1', ds)}
          aoZerar={zerar}
        />
      ) : (
        <Planejador
          key={aba}
          curriculo={CURRICULOS[aba]}
          sessao={estado[aba]}
          aoCiclar={(id) => ciclarStatus(aba, id)}
          aoAlternarFeita={(id) => alternarCursada(aba, id)}
          aoAvancarPeriodo={(ds) => avancarPeriodo(aba, ds)}
          aoPreencher={() => preencher(aba, CURRICULOS[aba])}
          aoReatribuir={(id, p) => reatribuir(aba, id, p)}
          aoZerar={zerar}
        />
      )}
      <AcoesExportar estado={estado} aoImportar={setEstado} />
    </div>
  )
}
