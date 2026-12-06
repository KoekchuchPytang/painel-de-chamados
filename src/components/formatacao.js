/** Texto exibido no lugar de uma data que não pode ser formatada. */
export const TEXTO_DATA_INDISPONIVEL = 'Data indisponível';

/**
 * Formata uma data como "dd/mm/aaaa hh:mm" (pt-BR, 24 horas).
 *
 * Monta o texto a partir das partes de Intl.DateTimeFormat (formatToParts),
 * porque a vírgula entre data e hora varia entre versões do ICU.
 * Valor que não é Date válida devolve "Data indisponível" e nunca lança erro.
 *
 * @param {unknown} data Data a formatar.
 * @param {string} [fusoHorario] Fuso opcional (ex.: 'UTC'); sem ele, usa o fuso local.
 * @returns {string}
 */
export function formatarDataHora(data, fusoHorario) {
  // Só aceita objetos Date cujo tempo seja um número válido.
  if (!(data instanceof Date) || Number.isNaN(data.getTime())) {
    return TEXTO_DATA_INDISPONIVEL;
  }

  try {
    const formatador = new Intl.DateTimeFormat('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23', // 24 horas, meia-noite como 00
      timeZone: fusoHorario,
    });

    // Transforma a lista de partes em um mapa: { day: '31', month: '12', ... }
    const partes = {};
    for (const parte of formatador.formatToParts(data)) {
      partes[parte.type] = parte.value;
    }

    return `${partes.day}/${partes.month}/${partes.year} ${partes.hour}:${partes.minute}`;
  } catch {
    // Fuso inválido, por exemplo: nunca propaga o erro.
    return TEXTO_DATA_INDISPONIVEL;
  }
}
