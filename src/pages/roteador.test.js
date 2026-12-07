// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { iniciarRoteador } from './roteador.js';

// A página da lista é trocada por uma página falsa que SE INSCREVE na sessão.
// Assim dá para provar que o roteador cancela a inscrição ao trocar de página
// (a página real da lista ainda não assina nada). Nos outros testes, a página
// falsa também serve para saber quantas vezes a lista foi criada.
vi.mock('./pagina-lista.js', () => ({
  criarPaginaLista: ({ sessao }) => {
    const elemento = document.createElement('section');
    elemento.className = 'pagina-lista-falsa';
    const cancelar = sessao.aoMudarUsuario(() => {});
    return { elemento, destruir: cancelar };
  },
}));

// A página de novo chamado também é falsa e se inscreve na sessão,
// pelo mesmo motivo (o formulário real exige uma sessão completa).
vi.mock('./pagina-novo.js', () => ({
  criarPaginaNovo: ({ sessao }) => {
    const elemento = document.createElement('section');
    elemento.className = 'pagina-novo-falsa';
    const cancelar = sessao.aoMudarUsuario(() => {});
    return { elemento, destruir: cancelar };
  },
}));

// A página de resumo falsa só marca a classe, para provar que a rota chegou nela.
vi.mock('./pagina-resumo.js', () => ({
  criarPaginaResumo: () => {
    const elemento = document.createElement('section');
    elemento.className = 'pagina-resumo-falsa';
    return { elemento, destruir() {} };
  },
}));

// A página de detalhe falsa mostra o id recebido do roteador no texto.
// Ela se inscreve na sessão, como a real faz quando há chamado exibido.
vi.mock('./pagina-detalhe.js', () => ({
  criarPaginaDetalhe: ({ sessao }, id) => {
    const elemento = document.createElement('section');
    elemento.className = 'pagina-detalhe-falsa';
    elemento.textContent = id;
    const cancelar = sessao.aoMudarUsuario(() => {});
    return { elemento, destruir: cancelar };
  },
}));

/**
 * Sessão falsa que conta registros e cancelamentos de ouvintes.
 * `ativos()` devolve quantos ouvintes continuam registrados.
 */
function criarSessaoContadora() {
  const contagem = { registros: 0, cancelamentos: 0 };
  return {
    contagem,
    ativos: () => contagem.registros - contagem.cancelamentos,
    aoMudarUsuario() {
      contagem.registros += 1;
      let cancelado = false;
      return () => {
        // Só conta o primeiro cancelamento de cada registro.
        if (!cancelado) {
          cancelado = true;
          contagem.cancelamentos += 1;
        }
      };
    },
  };
}

/** Roteadores iniciados no teste, para encerrar no afterEach. */
const roteadoresAbertos = [];

/** Inicia o roteador sobre a janela do jsdom, com o hash informado. */
function iniciar(hashInicial, sessao = criarSessaoContadora()) {
  window.location.hash = hashInicial;
  const areaPrincipal = document.createElement('main');
  const roteador = iniciarRoteador({
    areaPrincipal,
    dependencias: { sessao },
    janela: window,
  });
  roteadoresAbertos.push(roteador);
  return { roteador, areaPrincipal, sessao };
}

/** Troca o hash e renderiza na hora (sem esperar o evento hashchange). */
function navegar(roteador, hash) {
  window.location.hash = hash;
  roteador.renderizar();
}

afterEach(() => {
  for (const roteador of roteadoresAbertos) {
    roteador.parar();
  }
  roteadoresAbertos.length = 0;
  window.location.hash = '';
});

describe('iniciarRoteador', () => {
  it.each([
    ['', 'pagina-lista-falsa'],
    ['#/', 'pagina-lista-falsa'],
    ['#/novo', 'pagina-novo-falsa'],
    ['#/resumo', 'pagina-resumo-falsa'],
    ['#/chamado/abc', 'pagina-detalhe-falsa'],
    ['#/qualquer-coisa', 'pagina-nao-encontrada'],
  ])(
    'ao iniciar com o hash "%s", a área principal mostra só a página "%s"',
    (hash, classeEsperada) => {
      const { areaPrincipal } = iniciar(hash);

      expect(areaPrincipal.children).toHaveLength(1);
      expect(areaPrincipal.firstElementChild.classList).toContain(
        classeEsperada,
      );
    },
  );

  it('a rota de detalhe passa o id decodificado à página', () => {
    const { areaPrincipal } = iniciar('#/chamado/a%20b');

    expect(areaPrincipal.firstElementChild.textContent).toBe('a b');
  });

  it('hash malformado ("%") mostra "não encontrada" sem criar a página da lista', () => {
    const { areaPrincipal, sessao } = iniciar('#/chamado/%E0%A4%A');

    expect(areaPrincipal.children).toHaveLength(1);
    expect(areaPrincipal.firstElementChild.classList).toContain(
      'pagina-nao-encontrada',
    );
    // A página falsa da lista se inscreveria na sessão; nenhuma inscrição ocorreu.
    expect(sessao.contagem.registros).toBe(0);
  });

  it('o evento hashchange também renderiza a nova rota', () => {
    const { areaPrincipal } = iniciar('#/');

    window.location.hash = '#/invalida';
    window.dispatchEvent(new window.HashChangeEvent('hashchange'));

    expect(areaPrincipal.firstElementChild.classList).toContain(
      'pagina-nao-encontrada',
    );
  });

  it('parar remove o ouvinte de hashchange e destrói a página atual', () => {
    const { roteador, areaPrincipal, sessao } = iniciar('#/');
    expect(sessao.ativos()).toBe(1);

    roteador.parar();
    const conteudoAntes = areaPrincipal.innerHTML;
    window.location.hash = '#/invalida';
    window.dispatchEvent(new window.HashChangeEvent('hashchange'));

    expect(sessao.ativos()).toBe(0);
    expect(areaPrincipal.innerHTML).toBe(conteudoAntes);
  });

  // Property 18: trocar de página cancela as inscrições da página anterior.
  // Validates: Requirements 1.4, 2.4, 13.11
  it.each([
    ['lista para rota inválida', ['#/', '#/invalida']],
    ['rota inválida para lista', ['#/invalida', '#/']],
    ['lista para #/novo', ['#/', '#/novo']],
    ['lista para detalhe', ['#/', '#/chamado/abc']],
    ['lista, inválida, lista, detalhe', ['#/', '#/x', '#/', '#/chamado/1']],
    ['lista repetida', ['#/', '#/', '#/']],
  ])(
    'Property 18: navegação %s deixa só a inscrição da página atual',
    (_nome, hashes) => {
      const { roteador, areaPrincipal, sessao } = iniciar(hashes[0]);

      hashes.slice(1).forEach((hash) => navegar(roteador, hash));

      const ultimoHash = hashes[hashes.length - 1];
      // Lista, novo e detalhe (páginas falsas) se inscrevem na sessão; "não encontrada" não.
      const seInscreve = (hash) =>
        hash === '#/' || hash === '#/novo' || hash.startsWith('#/chamado/');
      const terminouEmPaginaInscrita = seInscreve(ultimoHash);
      const paginasInscritasCriadas = hashes.filter(seInscreve).length;

      // Sempre exatamente uma página na área principal.
      expect(areaPrincipal.children).toHaveLength(1);
      // Cada página criada se inscreveu 1 vez; só a atual (se assina) continua inscrita.
      expect(sessao.contagem.registros).toBe(paginasInscritasCriadas);
      expect(sessao.ativos()).toBe(terminouEmPaginaInscrita ? 1 : 0);
    },
  );
});
