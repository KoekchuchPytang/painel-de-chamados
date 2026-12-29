import { describe, it, expect } from 'vitest';
import { mudarStatus, assumirChamado, reabrirChamado } from './regras-status';
import { ORDEM_STATUS, Perfil, Status } from './constantes';
import type { Chamado } from './modelo-chamado';
import type { ResultadoTransicao, Usuario } from './regras-status';

const DATA_CRIACAO = new Date('2024-05-10T14:30:00.000Z');
const DATA_ATUAL = new Date('2024-05-11T09:00:00.000Z');

const COMENTARIO = {
  autor: 'Bruno',
  texto: 'Reiniciei o serviço.',
  data: new Date('2024-05-10T15:00:00.000Z'),
};

// Monta um Chamado completo; `sobrescritas` altera apenas os campos do teste.
function chamadoCom(sobrescritas: Record<string, unknown> = {}): Chamado {
  // O cast permite campos de teste fora do tipo (por exemplo, id numérico ou dados inválidos).
  return {
    id: 1,
    titulo: 'Impressora sem toner',
    descricao: 'A impressora do 2º andar parou de imprimir.',
    categoria: 'Hardware',
    prioridade: 'Alta',
    status: Status.ABERTO,
    solicitante: 'Ana',
    responsavel: null,
    dataCriacao: DATA_CRIACAO,
    dataAtualizacao: DATA_CRIACAO,
    comentarios: [],
    ...sobrescritas,
  } as unknown as Chamado;
}

const DATAS_INVALIDAS: Array<[string, unknown]> = [
  ['ausente', undefined],
  ['nula', null],
  ['texto', '2024-05-11'],
  ['número', 1715418000000],
  ['Date inválido', new Date('data inválida')],
];

describe('mudarStatus', () => {
  it('muda Em andamento para Resolvido quando há comentário', () => {
    const chamado = chamadoCom({
      status: Status.EM_ANDAMENTO,
      responsavel: 'Bruno',
      comentarios: [COMENTARIO],
    });

    const resultado = mudarStatus(
      chamado,
      Status.RESOLVIDO,
      Perfil.ATENDENTE,
      DATA_ATUAL,
    );

    expect(resultado.sucesso).toBe(true);
    expect(resultado.chamado!.status).toBe(Status.RESOLVIDO);
    expect(resultado.chamado!.dataAtualizacao).toEqual(DATA_ATUAL);
    expect(resultado.chamado!.comentarios).toEqual([COMENTARIO]);
    expect(chamado.status).toBe(Status.EM_ANDAMENTO);
  });

  it('muda Resolvido para Fechado', () => {
    const chamado = chamadoCom({
      status: Status.RESOLVIDO,
      responsavel: 'Bruno',
      comentarios: [COMENTARIO],
    });

    const resultado = mudarStatus(
      chamado,
      Status.FECHADO,
      Perfil.ATENDENTE,
      DATA_ATUAL,
    );

    expect(resultado.sucesso).toBe(true);
    expect(resultado.chamado!.status).toBe(Status.FECHADO);
    expect(resultado.chamado!.dataAtualizacao).toEqual(DATA_ATUAL);
  });

  it.each(DATAS_INVALIDAS)(
    'lança erro em português quando dataAtual é %s',
    (_descricao, dataAtual) => {
      expect(() =>
        mudarStatus(
          chamadoCom({ status: Status.RESOLVIDO }),
          Status.FECHADO,
          Perfil.ATENDENTE,
          dataAtual as Date,
        ),
      ).toThrow('A data atual é obrigatória e deve ser uma data válida.');
    },
  );
});

describe('assumirChamado', () => {
  it('assume um Chamado Aberto: vai para Em andamento com o responsável', () => {
    const chamado = chamadoCom();
    const usuario = { nome: 'Bruno', perfil: Perfil.ATENDENTE };

    const resultado = assumirChamado(chamado, usuario, DATA_ATUAL);

    expect(resultado.sucesso).toBe(true);
    expect(resultado.chamado!.status).toBe(Status.EM_ANDAMENTO);
    expect(resultado.chamado!.responsavel).toBe('Bruno');
    expect(resultado.chamado!.dataAtualizacao).toEqual(DATA_ATUAL);
    expect(chamado.status).toBe(Status.ABERTO);
    expect(chamado.responsavel).toBeNull();
  });

  it.each(DATAS_INVALIDAS)(
    'lança erro em português quando dataAtual é %s',
    (_descricao, dataAtual) => {
      expect(() =>
        assumirChamado(
          chamadoCom(),
          { nome: 'Bruno', perfil: Perfil.ATENDENTE },
          dataAtual as Date,
        ),
      ).toThrow('A data atual é obrigatória e deve ser uma data válida.');
    },
  );
});

describe('reabrirChamado', () => {
  it('reabre um Chamado Resolvido: volta para Em andamento e preserva os demais dados', () => {
    const chamado = chamadoCom({
      status: Status.RESOLVIDO,
      responsavel: 'Bruno',
      comentarios: [COMENTARIO],
    });

    const resultado = reabrirChamado(chamado, Perfil.ATENDENTE, DATA_ATUAL);

    expect(resultado.sucesso).toBe(true);
    expect(resultado.chamado!.status).toBe(Status.EM_ANDAMENTO);
    expect(resultado.chamado!.responsavel).toBe('Bruno');
    expect(resultado.chamado!.comentarios).toEqual([COMENTARIO]);
    expect(resultado.chamado!.dataCriacao).toEqual(DATA_CRIACAO);
    expect(resultado.chamado!.dataAtualizacao).toEqual(DATA_ATUAL);
    expect(chamado.status).toBe(Status.RESOLVIDO);
  });

  it.each(DATAS_INVALIDAS)(
    'lança erro em português quando dataAtual é %s',
    (_descricao, dataAtual) => {
      expect(() =>
        reabrirChamado(
          chamadoCom({ status: Status.RESOLVIDO }),
          Perfil.ATENDENTE,
          dataAtual as Date,
        ),
      ).toThrow('A data atual é obrigatória e deve ser uma data válida.');
    },
  );
});

// Feature: dominio-e-dados, Property 6: resolver um chamado Em andamento exige ao menos um comentário, e só isso decide essa regra
describe('Property 6: resolver exige ao menos um comentário', () => {
  const SEM_COMENTARIO: Array<[string, Record<string, unknown>]> = [
    ['lista vazia', { comentarios: [] }],
    ['campo ausente', { comentarios: undefined }],
    ['nulo', { comentarios: null }],
    ['texto (não lista)', { comentarios: 'Reiniciei o serviço.' }],
    ['número (não lista)', { comentarios: 3 }],
    ['objeto (não lista)', { comentarios: { length: 2 } }],
  ];

  const COM_COMENTARIO: Array<[string, unknown]> = [
    ['um comentário', [COMENTARIO]],
    [
      'vários comentários',
      [COMENTARIO, { ...COMENTARIO, texto: 'Resolvido.' }],
    ],
  ];

  // Variações dos demais campos, que não podem influenciar a regra.
  const OUTROS_CAMPOS: Array<[string, Record<string, unknown>]> = [
    ['sem responsável', { responsavel: null, prioridade: 'Baixa' }],
    ['com responsável', { responsavel: 'Bruno', prioridade: 'Alta' }],
    [
      'outra categoria e solicitante',
      { categoria: 'Software', solicitante: 'Carla', titulo: 'Erro no login' },
    ],
  ];

  function resolver(sobrescritas: Record<string, unknown>) {
    return mudarStatus(
      chamadoCom({ status: Status.EM_ANDAMENTO, ...sobrescritas }),
      Status.RESOLVIDO,
      Perfil.ATENDENTE,
      DATA_ATUAL,
    );
  }

  describe.each(OUTROS_CAMPOS)('com os outros campos: %s', (_nome, outros) => {
    it.each(SEM_COMENTARIO)(
      'recusa com motivo sobre comentário quando os comentários são %s',
      (_descricao, comentarios) => {
        const resultado = resolver({ ...outros, ...comentarios });

        expect(resultado.sucesso).toBe(false);
        expect(resultado.chamado).toBeUndefined();
        expect(resultado.motivo).toMatch(/comentário/);
      },
    );

    it.each(COM_COMENTARIO)(
      'aceita quando há %s',
      (_descricao, comentarios) => {
        const resultado = resolver({ ...outros, comentarios });

        expect(resultado.sucesso).toBe(true);
        expect(resultado.chamado!.status).toBe(Status.RESOLVIDO);
        expect(resultado.chamado!.comentarios).toEqual(comentarios);
      },
    );
  });
});

// Feature: dominio-e-dados, Property 7: a transição só é aceita quando o destino é o próximo da ordem, ou é a reabertura de um Resolvido
describe('Property 7: ordem das transições de status', () => {
  const DESTINOS_FORA_DE_STATUS: Array<[string, unknown]> = [
    ['texto desconhecido', 'Cancelado'],
    ['caixa diferente', 'aberto'],
    ['texto vazio', ''],
    ['ausente', undefined],
    ['nulo', null],
    ['número', 2],
  ];

  // Todos os pares (origem, destino) entre os 4 status.
  const PARES = ORDEM_STATUS.flatMap((origem) =>
    ORDEM_STATUS.map((destino): [Status, Status] => [origem, destino]),
  );

  // Chamado com comentário, para que a regra de resolver não interfira na ordem.
  function chamadoNoStatus(status: Status) {
    return chamadoCom({
      status,
      responsavel: 'Bruno',
      comentarios: [COMENTARIO],
    });
  }

  function ehProximo(origem: Status, destino: Status) {
    return ORDEM_STATUS.indexOf(destino) === ORDEM_STATUS.indexOf(origem) + 1;
  }

  it.each(PARES)(
    'mudarStatus de %s para %s só é aceito quando o destino é o próximo da ordem',
    (origem, destino) => {
      const chamado = chamadoNoStatus(origem);

      const resultado = mudarStatus(
        chamado,
        destino,
        Perfil.ATENDENTE,
        DATA_ATUAL,
      );

      expect(resultado.sucesso).toBe(ehProximo(origem, destino));
      if (resultado.sucesso) {
        expect(resultado.chamado!.status).toBe(destino);
      } else {
        expect(resultado.chamado).toBeUndefined();
        expect(typeof resultado.motivo).toBe('string');
      }
      expect(chamado.status).toBe(origem);
    },
  );

  describe.each(ORDEM_STATUS)('a partir de %s', (origem) => {
    it.each(DESTINOS_FORA_DE_STATUS)(
      'mudarStatus recusa destino fora de Status: %s',
      (_descricao, destino) => {
        const resultado = mudarStatus(
          chamadoNoStatus(origem),
          destino as Status,
          Perfil.ATENDENTE,
          DATA_ATUAL,
        );

        expect(resultado.sucesso).toBe(false);
        expect(resultado.chamado).toBeUndefined();
        expect(typeof resultado.motivo).toBe('string');
      },
    );

    it('reabrirChamado só é aceito quando o Chamado está Resolvido, e volta para Em andamento', () => {
      const resultado = reabrirChamado(
        chamadoNoStatus(origem),
        Perfil.ATENDENTE,
        DATA_ATUAL,
      );

      expect(resultado.sucesso).toBe(origem === Status.RESOLVIDO);
      if (resultado.sucesso) {
        expect(resultado.chamado!.status).toBe(Status.EM_ANDAMENTO);
      } else {
        expect(resultado.chamado).toBeUndefined();
      }
    });
  });

  it('mudarStatus nunca aceita a volta de Resolvido para Em andamento (só a reabertura aceita)', () => {
    const resultado = mudarStatus(
      chamadoNoStatus(Status.RESOLVIDO),
      Status.EM_ANDAMENTO,
      Perfil.ATENDENTE,
      DATA_ATUAL,
    );

    expect(resultado.sucesso).toBe(false);
  });
});

// Feature: dominio-e-dados, Property 8: um chamado Fechado nunca muda de status nem é reaberto, para nenhum perfil
describe('Property 8: Fechado é definitivo', () => {
  const PERFIS: Array<[string, unknown]> = [
    ['Solicitante', Perfil.SOLICITANTE],
    ['Atendente', Perfil.ATENDENTE],
  ];

  // Os 4 status válidos e alguns destinos fora de Status.
  const DESTINOS: Array<[string, unknown]> = [
    ...ORDEM_STATUS.map((status): [string, unknown] => [
      `status ${status}`,
      status,
    ]),
    ['texto desconhecido', 'Cancelado'],
    ['ausente', undefined],
    ['nulo', null],
  ];

  // Chamados Fechados com e sem comentários e responsável.
  const CHAMADOS_FECHADOS: Array<[string, Chamado]> = [
    ['sem comentários', chamadoCom({ status: Status.FECHADO })],
    [
      'com comentário e responsável',
      chamadoCom({
        status: Status.FECHADO,
        responsavel: 'Bruno',
        comentarios: [COMENTARIO],
      }),
    ],
  ];

  describe.each(CHAMADOS_FECHADOS)('chamado Fechado %s', (_nome, chamado) => {
    describe.each(PERFIS)('perfil %s', (_nomePerfil, perfil) => {
      it.each(DESTINOS)(
        'mudarStatus recusa o destino: %s',
        (_descricao, destino) => {
          const resultado = mudarStatus(
            chamado,
            destino as Status,
            perfil as Perfil,
            DATA_ATUAL,
          );

          expect(resultado.sucesso).toBe(false);
          expect(resultado.chamado).toBeUndefined();
          expect(typeof resultado.motivo).toBe('string');
          expect(chamado.status).toBe(Status.FECHADO);
        },
      );

      it('reabrirChamado recusa a reabertura', () => {
        const resultado = reabrirChamado(chamado, perfil as Perfil, DATA_ATUAL);

        expect(resultado.sucesso).toBe(false);
        expect(resultado.chamado).toBeUndefined();
        expect(typeof resultado.motivo).toBe('string');
        expect(chamado.status).toBe(Status.FECHADO);
      });
    });

    // Com o perfil permitido, o motivo da recusa cita o estado Fechado.
    it.each(DESTINOS)(
      'mudarStatus do Atendente cita o estado Fechado ao recusar o destino: %s',
      (_descricao, destino) => {
        const resultado = mudarStatus(
          chamado,
          destino as Status,
          Perfil.ATENDENTE,
          DATA_ATUAL,
        );

        // Destino Fechado também é recusado por ser definitivo, não por permissão.
        expect(resultado.motivo).toMatch(/Fechado/);
      },
    );

    it('reabrirChamado do Atendente informa que o Fechado nunca é reaberto', () => {
      const resultado = reabrirChamado(chamado, Perfil.ATENDENTE, DATA_ATUAL);

      expect(resultado.motivo).toMatch(/nunca é reaberto/);
    });
  });
});

// Feature: dominio-e-dados, Property 9: reabrir só é aceito para um Chamado Resolvido e por um Atendente, e o resultado preserva responsável, comentários e data de criação
describe('Property 9: reabertura', () => {
  const PERFIS: Array<[string, unknown]> = [
    ['Solicitante', Perfil.SOLICITANTE],
    ['Atendente', Perfil.ATENDENTE],
    ['desconhecido', 'Administrador'],
    ['ausente', undefined],
    ['nulo', null],
  ];
  const RESPONSAVEIS = [
    ['sem responsável', null],
    ['com responsável', 'Bruno'],
  ];
  const COMENTARIOS = [
    ['sem comentários', []],
    ['com um comentário', [COMENTARIO]],
    [
      'com vários comentários',
      [COMENTARIO, { ...COMENTARIO, texto: 'Resolvido.' }],
    ],
  ];

  describe.each(ORDEM_STATUS)('chamado %s', (status) => {
    describe.each(RESPONSAVEIS)('%s', (_nomeResp, responsavel) => {
      describe.each(COMENTARIOS)('%s', (_nomeCom, comentarios) => {
        it.each(PERFIS)('perfil %s', (_nomePerfil, perfil) => {
          const chamado = chamadoCom({ status, responsavel, comentarios });
          const resultado = reabrirChamado(
            chamado,
            perfil as Perfil,
            DATA_ATUAL,
          );
          const deveAceitar =
            perfil === Perfil.ATENDENTE && status === Status.RESOLVIDO;

          expect(resultado.sucesso).toBe(deveAceitar);
          if (deveAceitar) {
            expect(resultado.chamado!.status).toBe(Status.EM_ANDAMENTO);
            expect(resultado.chamado!.dataAtualizacao).toEqual(DATA_ATUAL);
            expect(resultado.chamado!.responsavel).toBe(responsavel);
            expect(resultado.chamado!.comentarios).toEqual(comentarios);
            expect(resultado.chamado!.dataCriacao).toEqual(DATA_CRIACAO);
          } else {
            expect(resultado.chamado).toBeUndefined();
            expect(typeof resultado.motivo).toBe('string');
            expect(resultado.motivo).not.toBe('');
          }
        });
      });
    });
  });
});

// Feature: dominio-e-dados, Property 10: toda ação do domínio devolve um novo objeto e nunca modifica os parâmetros recebidos
describe('Property 10: imutabilidade das ações de status', () => {
  const ATENDENTE = { nome: 'Bruno', perfil: Perfil.ATENDENTE };
  const SOLICITANTE = { nome: 'Ana', perfil: Perfil.SOLICITANTE };

  const chamadoEm = (status: Status) =>
    chamadoCom({
      status,
      responsavel: status === Status.ABERTO ? null : 'Bruno',
      comentarios: [COMENTARIO],
    });

  // [descrição, ação, chamado, usuario, sucesso esperado]
  const CASOS: Array<
    [
      string,
      (chamado: Chamado, usuario: Usuario) => ResultadoTransicao,
      Chamado,
      Usuario,
      boolean,
    ]
  > = [
    [
      'mudarStatus aceito (Aberto para Em andamento)',
      (c: Chamado, u: Usuario) =>
        mudarStatus(c, Status.EM_ANDAMENTO, u.perfil, DATA_ATUAL),
      chamadoEm(Status.ABERTO),
      ATENDENTE,
      true,
    ],
    [
      'mudarStatus aceito (Em andamento para Resolvido)',
      (c: Chamado, u: Usuario) =>
        mudarStatus(c, Status.RESOLVIDO, u.perfil, DATA_ATUAL),
      chamadoEm(Status.EM_ANDAMENTO),
      ATENDENTE,
      true,
    ],
    [
      'mudarStatus aceito (Resolvido para Fechado)',
      (c: Chamado, u: Usuario) =>
        mudarStatus(c, Status.FECHADO, u.perfil, DATA_ATUAL),
      chamadoEm(Status.RESOLVIDO),
      ATENDENTE,
      true,
    ],
    [
      'mudarStatus recusado por perfil',
      (c: Chamado, u: Usuario) =>
        mudarStatus(c, Status.EM_ANDAMENTO, u.perfil, DATA_ATUAL),
      chamadoEm(Status.ABERTO),
      SOLICITANTE,
      false,
    ],
    [
      'mudarStatus recusado por transição fora da ordem',
      (c: Chamado, u: Usuario) =>
        mudarStatus(c, Status.FECHADO, u.perfil, DATA_ATUAL),
      chamadoEm(Status.ABERTO),
      ATENDENTE,
      false,
    ],
    [
      'mudarStatus recusado por falta de comentário',
      (c: Chamado, u: Usuario) =>
        mudarStatus(c, Status.RESOLVIDO, u.perfil, DATA_ATUAL),
      chamadoCom({ status: Status.EM_ANDAMENTO, responsavel: 'Bruno' }),
      ATENDENTE,
      false,
    ],
    [
      'reabrirChamado aceito',
      (c: Chamado, u: Usuario) => reabrirChamado(c, u.perfil, DATA_ATUAL),
      chamadoEm(Status.RESOLVIDO),
      ATENDENTE,
      true,
    ],
    [
      'reabrirChamado recusado por perfil',
      (c: Chamado, u: Usuario) => reabrirChamado(c, u.perfil, DATA_ATUAL),
      chamadoEm(Status.RESOLVIDO),
      SOLICITANTE,
      false,
    ],
    [
      'reabrirChamado recusado para chamado Fechado',
      (c: Chamado, u: Usuario) => reabrirChamado(c, u.perfil, DATA_ATUAL),
      chamadoEm(Status.FECHADO),
      ATENDENTE,
      false,
    ],
    [
      'assumirChamado aceito',
      (c: Chamado, u: Usuario) => assumirChamado(c, u, DATA_ATUAL),
      chamadoEm(Status.ABERTO),
      ATENDENTE,
      true,
    ],
    [
      'assumirChamado recusado por perfil',
      (c: Chamado, u: Usuario) => assumirChamado(c, u, DATA_ATUAL),
      chamadoEm(Status.ABERTO),
      SOLICITANTE,
      false,
    ],
    [
      'assumirChamado recusado por chamado que não está Aberto',
      (c: Chamado, u: Usuario) => assumirChamado(c, u, DATA_ATUAL),
      chamadoEm(Status.EM_ANDAMENTO),
      ATENDENTE,
      false,
    ],
    [
      'assumirChamado recusado por nome vazio',
      (c: Chamado, u: Usuario) =>
        assumirChamado(c, { ...u, nome: '  ' }, DATA_ATUAL),
      chamadoEm(Status.ABERTO),
      ATENDENTE,
      false,
    ],
  ];

  it.each(CASOS)(
    '%s não modifica chamado nem usuario',
    (_descricao, acao, chamado, usuario, sucessoEsperado) => {
      const chamadoAntes = structuredClone(chamado);
      const usuarioAntes = structuredClone(usuario);

      const resultado = acao(chamado, usuario);

      expect(resultado.sucesso).toBe(sucessoEsperado);
      expect(chamado).toEqual(chamadoAntes);
      expect(usuario).toEqual(usuarioAntes);
      if (sucessoEsperado) {
        expect(resultado.chamado).not.toBe(chamado);
      } else {
        expect(resultado.chamado).toBeUndefined();
      }
    },
  );
});

// Feature: dominio-e-dados, Property 11: assumir só é aceito para um Chamado Aberto, por um Atendente com Usuario válido, e define o responsável
describe('Property 11: assumir um chamado', () => {
  const PERFIS: Array<[string, unknown]> = [
    ['Solicitante', Perfil.SOLICITANTE],
    ['Atendente', Perfil.ATENDENTE],
    ['desconhecido', 'Administrador'],
    ['ausente', undefined],
    ['nulo', null],
  ];
  // [descrição, nome informado, nome esperado como responsável (null se inválido)]
  const NOMES: Array<[string, unknown, string | null]> = [
    ['nome simples', 'Bruno', 'Bruno'],
    ['nome com espaços nas pontas', '  Carla Dias  ', 'Carla Dias'],
    ['texto vazio', '', null],
    ['só espaços', '   ', null],
    ['ausente', undefined, null],
    ['nulo', null, null],
    ['número', 42, null],
  ];

  describe.each(ORDEM_STATUS)('chamado %s', (status) => {
    describe.each(NOMES)('nome: %s', (_nomeDescricao, nome, nomeEsperado) => {
      it.each(PERFIS)('perfil %s', (_nomePerfil, perfil) => {
        const chamado = chamadoCom({
          status,
          responsavel: status === Status.ABERTO ? null : 'Outro',
        });
        const usuario = { nome, perfil } as unknown as Usuario;
        const chamadoAntes = structuredClone(chamado);
        const deveAceitar =
          perfil === Perfil.ATENDENTE &&
          nomeEsperado !== null &&
          status === Status.ABERTO;

        const resultado = assumirChamado(chamado, usuario, DATA_ATUAL);

        expect(resultado.sucesso).toBe(deveAceitar);
        if (deveAceitar) {
          expect(resultado.chamado!.status).toBe(Status.EM_ANDAMENTO);
          expect(resultado.chamado!.responsavel).toBe(nomeEsperado);
          expect(resultado.chamado!.dataAtualizacao).toEqual(DATA_ATUAL);
        } else {
          expect(resultado.chamado).toBeUndefined();
          expect(typeof resultado.motivo).toBe('string');
          expect(resultado.motivo).not.toBe('');
        }
        expect(chamado).toEqual(chamadoAntes);
      });
    });
  });

  it.each([
    ['nulo', null],
    ['ausente', undefined],
    ['texto', 'Bruno'],
    ['número', 7],
  ])('recusa quando o usuário é %s', (_descricao, usuario) => {
    const resultado = assumirChamado(
      chamadoCom(),
      usuario as unknown as Usuario,
      DATA_ATUAL,
    );

    expect(resultado.sucesso).toBe(false);
    expect(resultado.chamado).toBeUndefined();
    expect(resultado.motivo).toMatch(/usuário/);
  });
});

// Feature: dominio-e-dados, Property 13: a checagem de permissão sempre precede as checagens de transição e de comentário
describe('Property 13: precedência da permissão', () => {
  const PERFIS_SEM_PERMISSAO: Array<[string, unknown]> = [
    ['Solicitante', Perfil.SOLICITANTE],
    ['desconhecido', 'Administrador'],
    ['ausente', undefined],
    ['nulo', null],
  ];

  // Chamados que, com um Atendente, seriam recusados por outra regra.
  const CHAMADOS_COM_OUTRA_VIOLACAO: Array<[string, Chamado]> = [
    ['Fechado', chamadoCom({ status: Status.FECHADO, responsavel: 'Bruno' })],
    ['Aberto', chamadoCom({ status: Status.ABERTO })],
    [
      'Em andamento sem comentário',
      chamadoCom({ status: Status.EM_ANDAMENTO, responsavel: 'Bruno' }),
    ],
    [
      'Resolvido',
      chamadoCom({
        status: Status.RESOLVIDO,
        responsavel: 'Bruno',
        comentarios: [COMENTARIO],
      }),
    ],
  ];

  // Inclui destinos fora da ordem, o salto de Em andamento sem comentário e destinos inválidos.
  const DESTINOS: Array<[string, unknown]> = [
    ...ORDEM_STATUS.map((status): [string, unknown] => [status, status]),
    ['texto desconhecido', 'Cancelado'],
    ['ausente', undefined],
  ];

  const MOTIVO_DE_PERMISSAO =
    /^(Somente o Atendente pode|Perfil inválido ou ausente\.)/;

  describe.each(CHAMADOS_COM_OUTRA_VIOLACAO)(
    'chamado %s',
    (_nomeChamado, chamado) => {
      describe.each(PERFIS_SEM_PERMISSAO)(
        'perfil %s',
        (_nomePerfil, perfil) => {
          it.each(DESTINOS)(
            'mudarStatus devolve o motivo de permissão para o destino: %s',
            (_descricao, destino) => {
              const resultado = mudarStatus(
                chamado,
                destino as Status,
                perfil as Perfil,
                DATA_ATUAL,
              );

              expect(resultado.sucesso).toBe(false);
              expect(resultado.chamado).toBeUndefined();
              expect(resultado.motivo).toMatch(MOTIVO_DE_PERMISSAO);
            },
          );

          it('reabrirChamado devolve o motivo de permissão', () => {
            const resultado = reabrirChamado(
              chamado,
              perfil as Perfil,
              DATA_ATUAL,
            );

            expect(resultado.sucesso).toBe(false);
            expect(resultado.chamado).toBeUndefined();
            expect(resultado.motivo).toMatch(MOTIVO_DE_PERMISSAO);
          });

          it.each([
            ['nome válido', 'Ana'],
            ['nome vazio', ''],
            ['nome ausente', undefined],
          ])(
            'assumirChamado devolve o motivo de permissão com %s',
            (_descricao, nome) => {
              const resultado = assumirChamado(
                chamado,
                { nome, perfil } as unknown as Usuario,
                DATA_ATUAL,
              );

              expect(resultado.sucesso).toBe(false);
              expect(resultado.chamado).toBeUndefined();
              expect(resultado.motivo).toMatch(MOTIVO_DE_PERMISSAO);
            },
          );
        },
      );
    },
  );
});
