// Contexto da aplicação: entrega o repositório, a sessão e o relógio a qualquer
// componente, sem precisar passar essas dependências de pai para filho.
// Só o main.tsx (e os testes) criam as instâncias; aqui apenas as distribuímos.
import { createContext, useContext, useSyncExternalStore } from 'react';
import type { ReactNode } from 'react';
import type { RepositorioChamados } from './services/repositorio-chamados';
import type { Sessao, Usuario } from './session/sessao';

// Tudo o que o Provider guarda.
type ValorDoContexto = {
  repositorio: RepositorioChamados;
  sessao: Sessao;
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
  obterDataAtual,
  children,
}: PropriedadesProvider) {
  return (
    <ContextoApp.Provider value={{ repositorio, sessao, obterDataAtual }}>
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
