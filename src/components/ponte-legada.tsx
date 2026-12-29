// PONTE TEMPORÁRIA. Será removida no próximo PR, quando as páginas "novo" e
// "detalhe" forem convertidas para React.
// Ela monta uma página antiga (feita com elementos DOM, em JS) dentro de uma
// <div> do React e a destrói quando o componente sai da tela.
import { useEffect, useRef } from 'react';
import { useDataAtual, useRepositorio, useSessao } from '../contexto';
import { criarPaginaDetalhe } from '../pages/pagina-detalhe.js';
import { criarPaginaNovo } from '../pages/pagina-novo.js';

type PropriedadesPonte = { tipo: 'novo' } | { tipo: 'detalhe'; id: string }; // a página antiga de detalhe recebe o id como 2º argumento

export function PonteLegada(propriedades: PropriedadesPonte) {
  const repositorio = useRepositorio();
  const sessao = useSessao();
  const obterDataAtual = useDataAtual();
  const divRef = useRef<HTMLDivElement>(null);
  // Só o id muda a página de detalhe; guardamos para usar nas dependências do efeito.
  const id = propriedades.tipo === 'detalhe' ? propriedades.id : undefined;
  const tipo = propriedades.tipo;

  useEffect(() => {
    // Navegar = trocar o hash da URL (o HashRouter reage a essa troca).
    const navegar = (hash: string) => {
      window.location.hash = hash;
    };
    const dependencias = { repositorio, sessao, obterDataAtual, navegar };
    const pagina =
      tipo === 'detalhe' && id !== undefined
        ? criarPaginaDetalhe(dependencias, id)
        : criarPaginaNovo(dependencias);
    const div = divRef.current;
    div?.replaceChildren(pagina.elemento);
    // Ao desmontar: cancela as inscrições da página antiga e limpa a div.
    return () => {
      pagina.destruir();
      div?.replaceChildren();
    };
  }, [tipo, id, repositorio, sessao, obterDataAtual]);

  return <div ref={divRef} />;
}
