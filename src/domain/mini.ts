import { Curriculo } from './curriculum'

// Fixture compartilhada pelos testes de domínio: currículo sintético com
// valores conhecidos, para que os esperados venham de um exemplo resolvido
// à mão, não da própria implementação.
export const mini: Curriculo = {
  versao: 'V1',
  titulo: 'Mini',
  vagasDeEletiva: 3,
  periodosDeEletiva: [{ periodo: 6, vagas: 3 }],
  obrigatorias: [
    { id: 'a', nome: 'A', creditos: 4, cargaHoraria: 60, periodo: 1 },
    { id: 'b', nome: 'B', creditos: 2, cargaHoraria: 30, periodo: 2 },
    { id: 'c', nome: 'C', creditos: 3, cargaHoraria: 45, periodo: 3 },
  ],
  eletivas: [
    { id: 'e1', nome: 'E1', creditos: 0, cargaHoraria: 0, periodo: null },
    { id: 'e2', nome: 'E2', creditos: 0, cargaHoraria: 0, periodo: null },
  ],
}
