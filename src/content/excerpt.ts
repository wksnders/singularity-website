/** The prose paragraphs of a markdown body as plain text: headings and blockquotes are skipped, links keep their label, emphasis marks go. */
export function plainParagraphs(body: string): string[] {
  return body
    /* Docs are CRLF: normalise line endings before splitting paragraphs. */
    .replace(/\r\n?/g, '\n')
    .split(/\n{2,}/)
    .map((block) => block.trim())
    .filter((block) => block && !block.startsWith('#') && !block.startsWith('>'))
    .map((block) =>
      block
        .replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1')
        .replace(/[*_`]/g, '')
        .replace(/\s+/g, ' ')
        .trim(),
    );
}

export const firstParagraph = (body: string): string => plainParagraphs(body)[0] ?? '';
