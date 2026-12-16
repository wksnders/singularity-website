import MarkdownIt from 'markdown-it';

const md = new MarkdownIt({
  html: false, // content is authored by us, but keep the door shut anyway
  linkify: true,
  typographer: true,
  breaks: false,
});

const cache = new Map<string, string>();

const paragraphCache = new Map<string, string[]>();

/** The top-level paragraphs of `source`, each rendered without its `<p>`, leaving out any other block (a list, a heading). */
export function renderParagraphs(key: string, source: string): string[] {
  const hit = paragraphCache.get(key);
  if (hit) return hit;
  const env = {};
  const tokens = md.parse(source, env);
  const paragraphs = tokens.flatMap((token, i) =>
    token.type === 'inline' && token.level === 1 && tokens[i - 1]?.type === 'paragraph_open' ? [md.renderer.renderInline(token.children ?? [], md.options, env)] : [],
  );
  paragraphCache.set(key, paragraphs);
  return paragraphs;
}

export function renderMarkdown(key: string, source: string): string {
  const hit = cache.get(key);
  if (hit !== undefined) return hit;
  const html = md.render(source);
  cache.set(key, html);
  return html;
}
