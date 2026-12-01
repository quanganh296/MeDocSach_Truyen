import type { Work } from '../../shared/types';

function htmlToPlainText(html: string): string {
  return html
    .replace(/<hr[^>]*>/gi, '\n\n* * *\n\n')
    .replace(/<\/p>/gi, '\n\n')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/blockquote>/gi, '\n\n')
    .replace(/<blockquote[^>]*>/gi, '> ')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function htmlToMarkdown(html: string): string {
  return html
    .replace(/<hr[^>]*>/gi, '\n\n---\n\n')
    .replace(/<strong[^>]*>(.*?)<\/strong>/gi, '**$1**')
    .replace(/<b[^>]*>(.*?)<\/b>/gi, '**$1**')
    .replace(/<em[^>]*>(.*?)<\/em>/gi, '*$1*')
    .replace(/<i[^>]*>(.*?)<\/i>/gi, '*$1*')
    .replace(/<blockquote[^>]*>(.*?)<\/blockquote>/gis, (_, inner: string) => {
      const clean = htmlToPlainText(inner);
      return `\n\n> ${clean.replace(/\n/g, '\n> ')}\n\n`;
    })
    .replace(/<\/p>/gi, '\n\n')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function slugifyFileName(title: string): string {
  return (
    title
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/đ/gi, 'd')
      .replace(/[^a-zA-Z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .toLowerCase() || 'tac-pham'
  );
}

function downloadBlob(content: string, filename: string, mime: string): void {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function exportWorkAsTxt(work: Work): void {
  const lines: string[] = [work.title.toUpperCase()];
  if (work.genre) lines.push(`Thể loại: ${work.genre}`);
  if (work.synopsis) lines.push('', work.synopsis);
  lines.push('', '========================================', '');

  work.chapters.forEach((ch, idx) => {
    lines.push(`${ch.title || `Chương ${idx + 1}`}`);
    lines.push('----------------------------------------');
    lines.push(htmlToPlainText(ch.content));
    lines.push('', '');
  });

  downloadBlob(lines.join('\n'), `${slugifyFileName(work.title)}.txt`, 'text/plain;charset=utf-8');
}

export function exportWorkAsMarkdown(work: Work): void {
  const lines: string[] = [`# ${work.title}`];
  if (work.genre) lines.push(`*Thể loại: ${work.genre}*`);
  if (work.synopsis) lines.push('', `> ${work.synopsis}`);
  lines.push('');

  work.chapters.forEach((ch, idx) => {
    lines.push(`## ${ch.title || `Chương ${idx + 1}`}`, '');
    lines.push(htmlToMarkdown(ch.content), '');
  });

  downloadBlob(
    lines.join('\n'),
    `${slugifyFileName(work.title)}.md`,
    'text/markdown;charset=utf-8'
  );
}

export function exportWorkAsHtmlBook(work: Work): void {
  const escapeHtml = (s: string) =>
    s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

  const chaptersHtml = work.chapters
    .map(
      (ch, idx) => `
      <section class="chapter">
        <h2>${escapeHtml(ch.title || `Chương ${idx + 1}`)}</h2>
        <div class="chapter-body">${ch.content || '<p></p>'}</div>
      </section>`
    )
    .join('\n');

  const doc = `<!doctype html>
<html lang="vi">
<head>
  <meta charset="UTF-8" />
  <title>${escapeHtml(work.title)}</title>
  <style>
    body { font-family: Georgia, 'Times New Roman', serif; max-width: 720px; margin: 48px auto; padding: 0 24px; color: #1c1917; background: #faf8f4; line-height: 1.85; font-size: 18px; }
    header { text-align: center; padding: 64px 0 48px; border-bottom: 1px solid #d6d3d1; margin-bottom: 48px; }
    h1 { font-size: 2.3rem; margin-bottom: 12px; }
    .meta { color: #78716c; font-style: italic; }
    .synopsis { margin-top: 20px; color: #44403c; }
    .chapter { margin-bottom: 64px; page-break-before: always; }
    .chapter h2 { font-size: 1.5rem; margin-bottom: 24px; color: #292524; }
    blockquote { border-left: 3px solid #b45309; padding-left: 16px; font-style: italic; color: #44403c; }
    hr { border: none; text-align: center; margin: 28px 0; }
    hr::before { content: '*   *   *'; letter-spacing: 0.5em; color: #78716c; }
    @media print { body { background: #fff; margin: 0 auto; } }
  </style>
</head>
<body>
  <header>
    <h1>${escapeHtml(work.title)}</h1>
    ${work.genre ? `<p class="meta">${escapeHtml(work.genre)}</p>` : ''}
    ${work.synopsis ? `<p class="synopsis">${escapeHtml(work.synopsis)}</p>` : ''}
  </header>
  ${chaptersHtml}
</body>
</html>`;

  downloadBlob(doc, `${slugifyFileName(work.title)}.html`, 'text/html;charset=utf-8');
}

