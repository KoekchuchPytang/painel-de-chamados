// Geração de CSV a partir da lista de chamados.
// Função pura: não acessa DOM, localStorage nem o relógio do sistema.
import type { Chamado } from './modelo-chamado';

// Separador de linhas: \r\n, como manda a RFC 4180 (o formato padrão de CSV).
// Não colocamos quebra de linha depois da última linha.
const SEPARADOR_DE_LINHAS = '\r\n';

// Títulos das colunas, na mesma ordem das células geradas em `celulasDoChamado`.
const CABECALHO = [
  'ID',
  'Título',
  'Descrição',
  'Categoria',
  'Status',
  'Prioridade',
  'Solicitante',
  'Responsável',
  'Criado em',
  'Atualizado em',
  'Comentários',
];

/**
 * Protege contra "injeção de fórmulas" em planilhas.
 * O Excel e o Google Planilhas tratam uma célula que começa com =, +, -, @,
 * tab ou \r como fórmula. Um texto como `=HYPERLINK(...)` digitado num chamado
 * seria executado quando alguém abrisse o CSV. Colocar um apóstrofo na frente
 * faz a planilha mostrar o texto em vez de calcular.
 * Espaços antes do caractere perigoso também são considerados, porque alguns
 * programas os ignoram e ainda assim leem a fórmula.
 * Esta etapa vem ANTES do escape de aspas: o apóstrofo precisa ficar dentro
 * do conteúdo da célula, e o escape só cuida do formato do CSV.
 */
export function protegerContraFormula(texto: string): string {
  if (/^ *[=+\-@\t\r]/.test(texto)) {
    return `'${texto}`;
  }
  return texto;
}

/**
 * Escapa uma célula: se tiver vírgula, aspas ou quebra de linha, ela vai entre
 * aspas duplas, e cada aspas dentro do texto é dobrada ("" representa ").
 */
export function escaparCelula(texto: string): string {
  if (/[",\r\n]/.test(texto)) {
    return `"${texto.replaceAll('"', '""')}"`;
  }
  return texto;
}

// Texto -> célula pronta: primeiro protege a fórmula, depois escapa.
function prepararCelula(texto: string): string {
  return escaparCelula(protegerContraFormula(texto));
}

// Valores de um chamado, na ordem do cabeçalho. Datas em ISO 8601 (UTC).
function celulasDoChamado(chamado: Chamado): string[] {
  return [
    chamado.id ?? '',
    chamado.titulo,
    chamado.descricao,
    chamado.categoria,
    chamado.status,
    chamado.prioridade,
    chamado.solicitante,
    chamado.responsavel ?? '',
    chamado.dataCriacao.toISOString(),
    chamado.dataAtualizacao.toISOString(),
    String(chamado.comentarios.length),
  ];
}

/**
 * Gera o texto CSV (com cabeçalho) de uma lista de chamados.
 * A ordem da lista recebida é mantida; quem chama decide filtro e ordenação.
 * Lista vazia gera só o cabeçalho.
 */
export function gerarCsv(chamados: Chamado[]): string {
  const linhas = [CABECALHO, ...chamados.map(celulasDoChamado)];
  return linhas
    .map((celulas) => celulas.map(prepararCelula).join(','))
    .join(SEPARADOR_DE_LINHAS);
}

/** Nome do arquivo com a data recebida, ex.: chamados-2025-03-20.csv. */
export function nomeArquivoCsv(data: Date): string {
  return `chamados-${data.toISOString().slice(0, 10)}.csv`;
}
