// Contexto da aplicação: entrega o repositório, a sessão e o relógio a qualquer
// componente, sem precisar passar essas dependências de pai para filho.
// Só o main.tsx (e os testes) criam as instâncias; aqui apenas as distribuímos.
import { createContext, useContext, useSyncExternalStore } from 'react';
import type { ReactNode } from 'react';
import type { RepositorioChamados } from './services/repositorio-chamados';
import type { Sessao, Usuario } from './session/sessao';
import type { PreferenciaTema } from './session/tema';
import type { Tema } from './domain/tema';

// Tudo o que o Provider guarda.
type ValorDoContexto = {
  repositorio: RepositorioChamados;
  sessao: Sessao;
  // Preferência de tema (claro/escuro), guardada à parte da sessão do usuário.
  preferenciaTema: PreferenciaTema;
  // Devolve a data de agora. Vem de fora para os testes poderem usar data fixa.
  obterDataAtual: () => Date;
};

// null = "fora do Provider". Os hooks abaixo avisam se isso acontecer.
const ContextoApp = createContext<ValorDoContexto | null>(null);

type PropriedadesProvider = ValorDoContexto & { children: ReactNode };

/** Provider: envolve a aplicação e disponibiliza as dependências. */
export function ProvedorApp({
  repositorio,
  sessao,
  preferenciaTema,
  obterDataAtual,
  children,
}: PropriedadesProvider) {
  return (
    <ContextoApp.Provider
      value={{ repositorio, sessao, preferenciaTema, obterDataAtual }}
    >
      {children}
    </ContextoApp.Provider>
  );
}

/** Lê o contexto; lança erro claro se o componente estiver fora do Provider. */
function useContextoApp(): ValorDoContexto {
  const valor = useContext(ContextoApp);
  if (valor === null) {
    throw new Error('Este hook só pode ser usado dentro de <ProvedorApp>.');
  }
  return valor;
}

/** Repositório de chamados (leitura e gravação). */
export function useRepositorio(): RepositorioChamados {
  return useContextoApp().repositorio;
}

/** Sessão (usuário atual e troca de usuário). */
export function useSessao(): Sessao {
  return useContextoApp().sessao;
}

/** Função que devolve a data atual. */
export function useDataAtual(): () => Date {
  return useContextoApp().obterDataAtual;
}

/**
 * Acompanha o usuário atual da sessão.
 * O useSyncExternalStore pede duas coisas: como "assinar" as mudanças
 * (sessao.aoMudarUsuario, que devolve a função de cancelar) e como ler o valor
 * de agora (sessao.obterUsuarioAtual). Quando o usuário muda, o React redesenha.
 */
export function useUsuarioAtual(): Usuario {
  const sessao = useSessao();
  return useSyncExternalStore(sessao.aoMudarUsuario, sessao.obterUsuarioAtual);
}

/** Preferência de tema (ler o tema atual e alternar). */
export function usePreferenciaTema(): PreferenciaTema {
  return useContextoApp().preferenciaTema;
}

/** Acompanha o tema atual: quando ele muda, o React redesenha o componente. */
export function useTema(): Tema {
  const preferencia = usePreferenciaTema();
  return useSyncExternalStore(preferencia.aoMudar, preferencia.obterTema);
}
