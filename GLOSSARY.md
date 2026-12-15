# Planejador de Período

Ferramenta para alunos de Engenharia de Computação do IPRJ/UERJ planejarem seus períodos sob os dois currículos vigentes e a transição entre eles.

## Language

### Currículos

**V1**:
O currículo atual, definido pela Deliberação nº 36/2007, com 10 períodos.
_Avoid_: curso velho, currículo atual (use V1), grade antiga

**V2**:
O novo currículo de Engenharia de Computação, que substituirá a **V1**, também com 10 períodos.
_Avoid_: curso novo, grade nova

**Transição**:
O momento em que um aluno ingressado na **V1** passa a ser exigido pela **V2**; o planejamento de transição decide o que integraliza e o que falta na V2.
_Avoid_: migração, mudança de grade

### Estrutura curricular

**Disciplina**:
Componente curricular identificável por código IPRJ (ex.: `IPRJ01-10758`), com créditos e carga horária.
_Avoid_: matéria (colloquial ok no texto, use Disciplina em dados/UI formal), cadeira

**Equivalência**:
Mapeamento entre uma **Disciplina** da **V1** e uma ou mais da **V2** que ela integraliza. Uma Equivalência pode ser 1→1, 1→2 ou 2→1.
_Avoid_: correspondência, similaridade

**Disciplina sem correspondência**:
**Disciplina** da **V1** que não tem **Equivalência** na **V2**; na transição, ela **não integraliza nada** na V2.
_Avoid_: caso a caso, adaptada

**Disciplina exclusiva da V2**:
**Disciplina** que só existe na **V2** (ex.: Aprendizado de Máquina, Iniciação à Engenharia); sempre exigida, sem origem na V1.
_Avoid_: disciplina nova (ambíguo — toda V2 é "nova")

**Vaga de Eletiva**:
Cota de eletiva que o currículo exige (6 na **V1**, 5 na **V2**), contada por quantidade, não por disciplina específica. **Equivalências** de eletiva preenchem vagas; eletiva V1 que virou obrigatória na V2 cumpre a obrigatória e não consome vaga.
_Avoid_: lista de eletivas, catálogo

**Equivalência total**:
Regra de aplicação: **Cursada** na V1 marca **todas** as disciplinas V2 alvo de sua **Equivalência**; quando várias origens apontam para o mesmo alvo, cursar qualquer uma cumpre o alvo.
_Avoid_: equivalência parcial, componente a componente

### Uso

**Cursada**:
**Disciplina** que o aluno marcou como já integralizada. O estado "cursada" é marcado pelo aluno e reflete em tempo real nas **Equivalências**.
_Avoid_: feita, concluída

**Fazendo**:
Estado intermediário de uma **Disciplina** que o aluno está cursando no semestre corrente: não integraliza créditos nem dispara **Equivalência**, e tem precedência visual sobre a disciplina planejada no **Plano**.
_Avoid_: em andamento, cursando

**Feita**:
**Disciplina** no estado final de integralização (sinônimo operacional de **Cursada**); só o estado Feita conta no **Progresso** e na **Transição**.
_Avoid_: completa, finalizada

**Plano**:
Alocação de **Disciplinas** ainda não **Cursadas** em períodos futuros, período a período.
_Avoid_: grade futura, cronograma

**Progresso**:
Total de créditos e carga horária **Cursada**, calculado separadamente para **V1** e **V2**.
_Avoid_: percentual do curso, andamento

**Período atual**:
Disciplinas **V2** que o aluno cursa agora na **Transição**, projetadas a partir das **Fazendo** da **V1**; **Fazendo** não integraliza, então o Período atual não entra no **Progresso** da **V2**.
_Avoid_: período corrente, em andamento

**Paridade**:
Escolha do aluno sobre o **Período atual** ser **par** ou **ímpar**. Define o **Próximo período** e só existe na **Transição**.
_Avoid_: alternância, semestre par/ímpar (ambíguo com o número do período)

**Próximo período**:
Recorte da **Transição** com as obrigatórias **V2** de paridade oposta à do **Período atual** que ainda têm alguma origem **V1** pendente. Não é um **Plano**: não aloca nada.
_Avoid_: próximo semestre, grade futura
