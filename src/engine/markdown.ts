/* Rendu Markdown simplifié en HTML sûr — cf. cahier des charges §4.5.
   Tout le texte est échappé avant transformation : le résultat peut être
   inséré avec {{{ }}} sans risque. Gère **gras**, *italique*, listes (- / 1.) et titres (#, ##, ###). */

export function renderMarkdown(src: string): string {
  if (!src || typeof src !== 'string') return '';
  let html = src
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');

  html = html
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/__([^_]+)__/g, '<strong>$1</strong>')
    .replace(/(^|[^*])\*([^*\n]+)\*/g, '$1<em>$2</em>')
    .replace(/(^|[^_])_([^_\n]+)_/g, '$1<em>$2</em>');

  const blocks = html.split(/\n\s*\n+/);
  const out: string[] = [];
  for (const block of blocks) {
    const lines = block.trim().split('\n');
    let para: string[] = [];
    let listOpen = false;
    const flushPara = () => {
      if (para.length) {
        out.push(`<p>${para.join('<br>')}</p>`);
        para = [];
      }
    };
    const closeList = () => {
      if (listOpen) {
        out.push('</ul>');
        listOpen = false;
      }
    };
    for (const rawLine of lines) {
      const line = rawLine.trim();
      if (!line) {
        flushPara();
        continue;
      }
      const heading = line.match(/^(#{1,3})\s+(.*)/);
      if (heading) {
        flushPara();
        closeList();
        const tag = heading[1].length === 1 ? 'h2' : heading[1].length === 2 ? 'h3' : 'h4';
        out.push(`<${tag}>${heading[2]}</${tag}>`);
        continue;
      }
      const listItem = line.match(/^([-*]|\d+\.)\s+(.*)/);
      if (listItem) {
        flushPara();
        if (!listOpen) {
          out.push('<ul>');
          listOpen = true;
        }
        out.push(`<li>${listItem[2]}</li>`);
        continue;
      }
      closeList();
      para.push(line);
    }
    flushPara();
    closeList();
  }
  return out.join('');
}
