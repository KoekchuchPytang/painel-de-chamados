// Faz o navegador baixar um texto como arquivo. Fica na interface porque usa o DOM.

// BOM UTF-8: três bytes no início que avisam o Excel de que o arquivo é UTF-8.
// Sem ele, o Excel pode mostrar acentos errados (ex.: "Descrição" vira "DescriÃ§Ã£o").
const BOM_UTF8 = '\uFEFF';

export function baixarTexto(conteudo: string, nomeArquivo: string): void {
  const blob = new Blob([BOM_UTF8 + conteudo], {
    type: 'text/csv;charset=utf-8',
  });
  const url = URL.createObjectURL(blob);
  // Link temporário: criado, clicado e removido.
  const link = document.createElement('a');
  link.href = url;
  link.download = nomeArquivo;
  document.body.appendChild(link);
  link.click();
  link.remove();
  // Libera a memória usada pela URL.
  URL.revokeObjectURL(url);
}
