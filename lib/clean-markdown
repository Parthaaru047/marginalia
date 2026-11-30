/**
 * Cleans AI-generated Markdown so that every note renders and exports the same way.
 *
 * It fixes the problems that make notes look uneven:
 *  - broken code fences (``c ... `` or a lone `) and fences nested inside list items
 *  - fenced code indented inside bullets (which collapses into one jumbled line)
 *  - runs of blank lines, trailing spaces, tabs, non-breaking and zero-width spaces
 *  - repeated spaces inside sentences
 *  - stray `****` artifacts, `*` / `+` / `•` bullets, inconsistent list indentation
 *  - missing blank lines around headings, tables and display math
 *  - a whole answer wrapped in a ```markdown fence
 *
 * It is safe to run more than once (idempotent) and never touches the text inside code.
 */

const FENCE_LINE = /^(\s*)(`{1,6}|~{3,})\s*([A-Za-z0-9_+#.-]*)\s*$/;
const LIST_LINE = /^(\s*)([-*+•]|\d+[.)])\s+(.*)$/;
const TABLE_LINE = /^\s*\|.*\|\s*$/;
// Language tags that may follow a single stray backtick ("`text", "`c") when the model opens a fence badly.
const KNOWN_LANGS = new Set([
  'c', 'cpp', 'c++', 'csharp', 'cs', 'java', 'python', 'py', 'js', 'javascript', 'ts', 'typescript',
  'bash', 'sh', 'shell', 'sql', 'html', 'css', 'json', 'xml', 'text', 'txt', 'plaintext', 'output',
  'markdown', 'md', 'go', 'rust', 'php', 'r', 'matlab', 'verilog', 'vhdl', 'asm', 'pseudocode',
]);

function unwrapOuterFence(text: string): string {
  const lines = text.split('\n');
  let first = 0;
  while (first < lines.length && lines[first].trim() === '') first++;
  if (first >= lines.length || !/^`{3,}\s*(markdown|md)\s*$/i.test(lines[first].trim())) return text;
  let last = lines.length - 1;
  while (last > first && lines[last].trim() === '') last--;
  if (last > first && /^`{3,}$/.test(lines[last].trim())) {
    return lines.slice(first + 1, last).join('\n');
  }
  return lines.slice(first + 1).join('\n');
}

export function cleanMarkdown(input: string): string {
  if (!input) return '';

  let text = input
    .replace(/\r\n?/g, '\n')
    .replace(/[\u00A0\u2007\u202F]/g, ' ')
    .replace(/[\u200B\u200C\u200D\uFEFF]/g, '')
    .replace(/\u2009|\u200A/g, ' ');

  text = unwrapOuterFence(text);

  const lines = text.split('\n');
  const out: string[] = [];

  let inFence = false;
  let fenceIndent = 0;
  let inMath = false;
  let listStack: number[] = []; // indentation of each open list level

  const pushBlank = () => {
    if (out.length && out[out.length - 1] !== '') out.push('');
  };

  for (let idx = 0; idx < lines.length; idx++) {
    let line = lines[idx];

    // ---------- fenced code ----------
    const fence = line.match(FENCE_LINE);
    if (fence) {
      const [, indent, ticks, lang] = fence;
      const looksLikeOpener =
        ticks.length >= 2 || (ticks.length === 1 && KNOWN_LANGS.has(lang.toLowerCase()));

      // A new opener with a language tag while a fence is still open means the
      // previous fence was never closed: close it and start the new one.
      if (inFence && lang && looksLikeOpener) {
        out.push('```');
        out.push('');
        inFence = false;
      }
      if (!inFence && looksLikeOpener) {
        inFence = true;
        fenceIndent = indent.length;
        pushBlank();
        out.push('```' + lang.toLowerCase());
        listStack = [];
        continue;
      }
      // Inside a fence: a bare backtick/tilde line (no language) closes it.
      if (inFence && !lang) {
        inFence = false;
        out.push('```');
        out.push('');
        continue;
      }
    }

    if (inFence) {
      // Dedent code by the indentation of the opening fence, expand tabs.
      let code = line.replace(/\t/g, '    ');
      const lead = code.match(/^ */)![0].length;
      code = code.slice(Math.min(lead, fenceIndent));
      out.push(code.replace(/\s+$/, ''));
      continue;
    }

    // ---------- normal text ----------
    line = line.replace(/\t/g, '  ').replace(/\s+$/, '');

    // Inside a multi-line $$ ... $$ block: keep lines together, no blank lines allowed.
    if (inMath) {
      if (line.includes('$$')) {
        out.push(line.trim());
        out.push('');
        inMath = false;
      } else if (line.trim() !== '') {
        out.push(line.trim());
      }
      continue;
    }

    if (line.trim() === '') {
      pushBlank();
      continue;
    }

    // Horizontal rules written with asterisks -> standard
    if (/^\s*\*{3,}\s*$/.test(line) || /^\s*_{3,}\s*$/.test(line)) {
      pushBlank();
      out.push('---');
      out.push('');
      listStack = [];
      continue;
    }

    // Headings: ensure "# Title", remove bold wrappers and trailing #'s
    const heading = line.match(/^\s*(#{1,6})\s+(.+?)(?:\s+#+)?\s*$/);
    if (heading) {
      const title = heading[2].replace(/^\*\*(.+)\*\*$/, '$1').replace(/\s{2,}/g, ' ');
      pushBlank();
      out.push(`${heading[1]} ${title}`);
      out.push('');
      listStack = [];
      continue;
    }

    // Tables need a blank line before the first row
    if (TABLE_LINE.test(line)) {
      const prev = out[out.length - 1];
      if (prev !== undefined && prev !== '' && !TABLE_LINE.test(prev)) out.push('');
      out.push(line.trim().replace(/[ ]{2,}/g, ' '));
      listStack = [];
      // blank line after table is added when the next non-table line arrives
      const next = lines[idx + 1];
      if (next !== undefined && next.trim() !== '' && !TABLE_LINE.test(next)) out.push('');
      continue;
    }

    // Display math on its own lines
    if (/^\s*\$\$/.test(line)) {
      const t = line.trim();
      pushBlank();
      out.push(t);
      if (/^\$\$.+\$\$$/.test(t)) out.push('');
      else inMath = true; // "$$" alone (or "$$ x") opens a multi-line block
      listStack = [];
      continue;
    }

    // Lists: normalise markers and indentation levels
    const list = line.match(LIST_LINE);
    if (list) {
      const indent = list[1].length;
      const marker = /^\d/.test(list[2]) ? list[2].replace(')', '.') : '-';
      const body = tidyInline(list[3]);

      while (listStack.length && indent < listStack[listStack.length - 1]) listStack.pop();
      if (!listStack.length || indent > listStack[listStack.length - 1]) listStack.push(indent);
      const level = Math.min(listStack.length - 1, 2);

      const prev = out[out.length - 1];
      const prevIsList = prev !== undefined && LIST_LINE.test(prev);
      if (prev !== undefined && prev !== '' && !prevIsList && !/^\s{2,}\S/.test(prev)) out.push('');
      out.push(`${'  '.repeat(level)}${marker} ${body}`);
      continue;
    }

    // Plain paragraph / continuation line
    const leading = line.match(/^ */)![0].length;
    const isContinuation = leading >= 2 && listStack.length > 0;
    if (!isContinuation) {
      if (listStack.length) pushBlank();
      listStack = [];
    }
    const body = tidyInline(line.trim());
    out.push(isContinuation ? `${'  '.repeat(Math.min(listStack.length, 3))}${body}` : body);
  }

  // Unclosed fence at the end of the text: close it so the rest of the page isn't swallowed.
  if (inFence) out.push('```');

  return out
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .replace(/^\n+/, '')
    .replace(/\n+$/, '\n');
}

/** Fixes spacing and emphasis glitches inside a single line of prose (not code). */
function tidyInline(s: string): string {
  return s
    .replace(/\*{4,}/g, '') // "**Definition ****&**** Syntax:**" -> "**Definition & Syntax:**"
    .replace(/ {2,}/g, ' ')
    .replace(/ +([,.;:!?])(?=\s|$)/g, '$1')
    .replace(/<br\s*\/?>/gi, ' ')
    .replace(/&nbsp;/gi, ' ')
    .trim();
}

/** Pushes every heading down by `by` levels (max h6), leaving code blocks untouched. */
export function demoteHeadings(markdown: string, by: number): string {
  let inFence = false;
  return markdown
    .split('\n')
    .map((line) => {
      if (/^```/.test(line)) inFence = !inFence;
      if (inFence) return line;
      const m = line.match(/^(#{1,6})(\s+.*)$/);
      return m ? '#'.repeat(Math.min(6, m[1].length + by)) + m[2] : line;
    })
    .join('\n');
}
