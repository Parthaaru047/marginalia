import {
  Document,
  Packer,
  Paragraph,
  TextRun,
  HeadingLevel,
  Table,
  TableRow,
  TableCell,
  WidthType,
  AlignmentType,
  BorderStyle,
  ShadingType,
  LineRuleType,
  LevelFormat,
  Footer,
  PageNumber,
} from 'docx';
import { cleanMarkdown } from './clean-markdown';

/* ------------------------------------------------------------------ */
/*  One place that defines how every note looks in Word.               */
/*  Change a value here and the whole document changes consistently.   */
/* ------------------------------------------------------------------ */
const FONT = 'Georgia'; // body + headings
const MONO = 'Consolas'; // code only
const SIZE = { body: 22, code: 20, table: 20, h1: 32, h2: 28, h3: 26, h4: 24, h5: 22, title: 44 }; // half-points
const COLOR = { heading: '1B2559', muted: '5B6482', rule: 'D5DAE8', codeBg: 'F3F5FA', codeBar: '4F6BFF', tableHead: 'E8EBF3', tableLine: 'B0B7C3' };
const GAP = { para: 140, listItem: 60, listEnd: 140 }; // twips of space after

type BlockType = 'heading' | 'p' | 'list' | 'code' | 'hr' | 'math' | 'table' | 'quote';

interface ListItem {
  level: number;
  text: string;
}

interface Block {
  type: BlockType;
  level?: number; // heading level in the markdown (1-6)
  text?: string;
  items?: ListItem[];
  ordered?: boolean;
  lines?: string[];
  header?: string[];
  rows?: string[][];
}

/** Convert common LaTeX commands to readable Unicode text for DOCX. */
function latexToText(latex: string): string {
  let s = latex.trim();
  const replacements: [RegExp, string][] = [
    [/\\frac\{([^}]*)\}\{([^}]*)\}/g, '($1)/($2)'],
    [/\\sqrt\{([^}]*)\}/g, '√($1)'],
    [/\\cdot/g, '·'],
    [/\\times/g, '×'],
    [/\\div/g, '÷'],
    [/\\pm/g, '±'],
    [/\\mp/g, '∓'],
    [/\\leq/g, '≤'],
    [/\\geq/g, '≥'],
    [/\\neq/g, '≠'],
    [/\\approx/g, '≈'],
    [/\\equiv/g, '≡'],
    [/\\rightarrow/g, '→'],
    [/\\rightarrow/g, '→'],
    [/\\leftarrow/g, '←'],
    [/\\Rightarrow/g, '⇒'],
    [/\\Leftarrow/g, '⇐'],
    [/\\leftrightarrow/g, '↔'],
    [/\\Leftrightarrow/g, '⇔'],
    [/\\infty/g, '∞'],
    [/\\sum/g, 'Σ'],
    [/\\int/g, '∫'],
    [/\\prod/g, '∏'],
    [/\\partial/g, '∂'],
    [/\\nabla/g, '∇'],
    [/\\oplus/g, '⊕'],
    [/\\ominus/g, '⊖'],
    [/\\odot/g, '⊙'],
    [/\\otimes/g, '⊗'],
    [/\\land/g, '∧'],
    [/\\lor/g, '∨'],
    [/\\lnot/g, '¬'],
    [/\\neg/g, '¬'],
    [/\\veebar/g, '⊻'],
    [/\\bar\{([^}]*)\}/g, '$1\u0304'],
    [/\\overline\{([^}]*)\}/g, '$1\u0304'],
    [/\\overrightarrow\{([^}]*)\}/g, '$1→'],
    [/\\alpha/g, 'α'],
    [/\\beta/g, 'β'],
    [/\\gamma/g, 'γ'],
    [/\\delta/g, 'δ'],
    [/\\epsilon/g, 'ε'],
    [/\\varepsilon/g, 'ε'],
    [/\\zeta/g, 'ζ'],
    [/\\eta/g, 'η'],
    [/\\theta/g, 'θ'],
    [/\\vartheta/g, 'ϑ'],
    [/\\iota/g, 'ι'],
    [/\\kappa/g, 'κ'],
    [/\\lambda/g, 'λ'],
    [/\\mu/g, 'μ'],
    [/\\nu/g, 'ν'],
    [/\\xi/g, 'ξ'],
    [/\\pi/g, 'π'],
    [/\\varpi/g, 'ϖ'],
    [/\\rho/g, 'ρ'],
    [/\\varrho/g, 'ϱ'],
    [/\\sigma/g, 'σ'],
    [/\\varsigma/g, 'ς'],
    [/\\tau/g, 'τ'],
    [/\\upsilon/g, 'υ'],
    [/\\phi/g, 'φ'],
    [/\\varphi/g, 'ϕ'],
    [/\\chi/g, 'χ'],
    [/\\psi/g, 'ψ'],
    [/\\omega/g, 'ω'],
    [/\\Gamma/g, 'Γ'],
    [/\\Delta/g, 'Δ'],
    [/\\Theta/g, 'Θ'],
    [/\\Lambda/g, 'Λ'],
    [/\\Xi/g, 'Ξ'],
    [/\\Pi/g, 'Π'],
    [/\\Sigma/g, 'Σ'],
    [/\\Phi/g, 'Φ'],
    [/\\Psi/g, 'Ψ'],
    [/\\Omega/g, 'Ω'],
    [/\\degree/g, '°'],
    [/\\circ/g, '°'],
    [/\\forall/g, '∀'],
    [/\\exists/g, '∃'],
    [/\\nexists/g, '∄'],
    [/\\in/g, '∈'],
    [/\\notin/g, '∉'],
    [/\\ni/g, '∋'],
    [/\\subset/g, '⊂'],
    [/\\supset/g, '⊃'],
    [/\\subseteq/g, '⊆'],
    [/\\supseteq/g, '⊇'],
    [/\\cup/g, '∪'],
    [/\\cap/g, '∩'],
    [/\\emptyset/g, '∅'],
    [/\\setminus/g, '∖'],
    [/\\{\\s*\\right\}/g, ''],
    [/\\left\(/g, '('],
    [/\\right\)/g, ')'],
    [/\\left\{/g, '{'],
    [/\\right\}/g, '}'],
    [/\\left\[/g, '['],
    [/\\right\]/g, ']'],
    [/\\,/g, ' '],
    [/\\!/g, ''],
    [/\\;/g, ' '],
    [/\\quad/g, '  '],
    [/\\qquad/g, '   '],
    [/\\text\{([^}]*)\}/g, '$1'],
    [/\\mathrm\{([^}]*)\}/g, '$1'],
    [/\\mathbf\{([^}]*)\}/g, '$1'],
    [/\\displaystyle/g, ''],
    [/\\limits/g, ''],
    [/\\to/g, '→'],
    [/\\gets/g, '←'],
    [/\\mapsto/g, '↦'],
    [/\\hbar/g, 'ℏ'],
    [/\\ell/g, 'ℓ'],
    [/\\Re/g, 'ℜ'],
    [/\\Im/g, 'ℑ'],
    [/\\aleph/g, 'ℵ'],
  ];
  for (const [re, rep] of replacements) {
    s = s.replace(re, rep);
  }
  s = s.replace(/\^\{([^}]*)\}/g, '^($1)');
  s = s.replace(/_\{([^}]*)\}/g, '_($1)');
  s = s.replace(/\^([0-9a-zA-Z])/g, '^$1');
  s = s.replace(/_([0-9a-zA-Z])/g, '_$1');
  s = s.replace(/\\[a-zA-Z]+/g, (m) => m.slice(1));
  return s;
}


function isTableRow(line: string): boolean {
  return /^\s*\|.*\|\s*$/.test(line);
}

function isTableSeparator(line: string): boolean {
  return /^\s*\|[\s:|-]+\|\s*$/.test(line) && /-/.test(line);
}

function parseTableRow(line: string): string[] {
  return line
    .trim()
    .replace(/^\|/, '')
    .replace(/\|$/, '')
    .split('|')
    .map((cell) => cell.trim());
}

const LIST_RE = /^(\s*)([-*+]|\d+[.)])\s+(.*)$/;
const BLOCK_START_RE = /^(```|#{1,6}\s|\s*([-*+]|\d+[.)])\s|-{3,}\s*$|>\s?|\$\$)/;

function parseBlocks(markdown: string): Block[] {
  const blocks: Block[] = [];
  const lines = markdown.split('\n');
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];

    // Fenced code
    if (line.startsWith('```')) {
      const code: string[] = [];
      i++;
      while (i < lines.length && !lines[i].startsWith('```')) {
        code.push(lines[i]);
        i++;
      }
      i++;
      blocks.push({ type: 'code', lines: code });
      continue;
    }

    // Display math
    if (line.trim().startsWith('$$')) {
      const first = line.trim().slice(2);
      if (first.endsWith('$$') && first.length >= 2) {
        blocks.push({ type: 'math', text: first.slice(0, -2) });
        i++;
        continue;
      }
      const math: string[] = first ? [first] : [];
      i++;
      while (i < lines.length && !lines[i].includes('$$')) {
        math.push(lines[i]);
        i++;
      }
      if (i < lines.length) {
        const last = lines[i].split('$$')[0];
        if (last.trim()) math.push(last);
        i++;
      }
      blocks.push({ type: 'math', text: math.join(' ') });
      continue;
    }

    // Headings
    const heading = line.match(/^(#{1,6})\s+(.*)$/);
    if (heading) {
      blocks.push({ type: 'heading', level: heading[1].length, text: heading[2].trim() });
      i++;
      continue;
    }

    // Horizontal rule
    if (/^(-{3,}|\*{3,}|_{3,})\s*$/.test(line)) {
      blocks.push({ type: 'hr' });
      i++;
      continue;
    }

    // Table
    if (isTableRow(line) && i + 1 < lines.length && isTableSeparator(lines[i + 1])) {
      const header = parseTableRow(line);
      i += 2;
      const rows: string[][] = [];
      while (i < lines.length && isTableRow(lines[i])) {
        rows.push(parseTableRow(lines[i]));
        i++;
      }
      blocks.push({ type: 'table', header, rows });
      continue;
    }

    // Block quote
    if (/^>\s?/.test(line)) {
      const parts: string[] = [];
      while (i < lines.length && /^>\s?/.test(lines[i])) {
        parts.push(lines[i].replace(/^>\s?/, '').trim());
        i++;
      }
      blocks.push({ type: 'quote', text: parts.join(' ') });
      continue;
    }

    // Lists (bullet or numbered, with nesting by indentation)
    const firstItem = line.match(LIST_RE);
    if (firstItem) {
      const ordered = /^\d/.test(firstItem[2]);
      const items: ListItem[] = [];
      const stack: number[] = [];
      while (i < lines.length) {
        const m = lines[i].match(LIST_RE);
        if (m) {
          // Stay in the same list when the marker kind matches at the top level.
          if (!stack.length && /^\d/.test(m[2]) !== ordered) break;
          const indent = m[1].length;
          while (stack.length && indent < stack[stack.length - 1]) stack.pop();
          if (!stack.length || indent > stack[stack.length - 1]) stack.push(indent);
          items.push({ level: Math.min(stack.length - 1, 2), text: m[3].trim() });
          i++;
        } else if (lines[i].trim() !== '' && /^\s{2,}\S/.test(lines[i]) && !lines[i].startsWith('```') && items.length) {
          // Wrapped continuation line of the previous item
          items[items.length - 1].text += ' ' + lines[i].trim();
          i++;
        } else if (lines[i].trim() === '' && i + 1 < lines.length && LIST_RE.test(lines[i + 1]) && /^\s/.test(lines[i + 1]) && items.length) {
          // A blank line between an item and its nested items does not end the list
          i++;
        } else {
          break;
        }
      }
      blocks.push({ type: 'list', ordered, items });
      continue;
    }

    if (line.trim() === '') {
      i++;
      continue;
    }

    // Paragraph: soft-wrapped lines become one paragraph (single spaces, no stray line breaks)
    const para: string[] = [];
    while (
      i < lines.length &&
      lines[i].trim() !== '' &&
      !BLOCK_START_RE.test(lines[i]) &&
      !(isTableRow(lines[i]) && i + 1 < lines.length && isTableSeparator(lines[i + 1]))
    ) {
      para.push(lines[i].trim());
      i++;
    }
    if (para.length) blocks.push({ type: 'p', text: para.join(' ') });
    else i++; // safety: never loop forever on an unexpected line
  }
  return blocks;
}

/* ---------------------------- inline text --------------------------- */

interface InlineStyle {
  bold?: boolean;
  italics?: boolean;
  color?: string;
}

const INLINE_RE =
  /(\*\*(?=\S)[^\n]+?\*\*|`[^`\n]+`|\$\$[^$\n]+\$\$|\$(?=[^\s$])[^$\n]*?[^\s$]\$|\$[^\s$]\$|\*(?=[^\s*])[^*\n]*?[^\s*]\*|\*[^\s*]\*)/g;

function runsFromInline(text: string, style: InlineStyle = {}, size = SIZE.body): TextRun[] {
  const runs: TextRun[] = [];
  let last = 0;
  let m: RegExpExecArray | null;
  const re = new RegExp(INLINE_RE.source, 'g');

  const plain = (t: string) => {
    if (!t) return;
    runs.push(new TextRun({ text: t, size, bold: style.bold, italics: style.italics, color: style.color }));
  };

  while ((m = re.exec(text))) {
    plain(text.slice(last, m.index));
    const token = m[0];
    if (token.startsWith('**')) {
      runs.push(...runsFromInline(token.slice(2, -2), { ...style, bold: true }, size));
    } else if (token.startsWith('`')) {
      runs.push(
        new TextRun({
          text: token.slice(1, -1),
          font: MONO,
          size: SIZE.code,
          bold: style.bold,
          shading: { type: ShadingType.CLEAR, fill: COLOR.codeBg },
        })
      );
    } else if (token.startsWith('$$')) {
      runs.push(new TextRun({ text: latexToText(token.slice(2, -2)), size, bold: style.bold, italics: true }));
    } else if (token.startsWith('$')) {
      runs.push(new TextRun({ text: latexToText(token.slice(1, -1)), size, bold: style.bold, italics: true }));
    } else {
      runs.push(...runsFromInline(token.slice(1, -1), { ...style, italics: true }, size));
    }
    last = m.index + token.length;
  }
  plain(text.slice(last));
  if (runs.length === 0) plain(text || ' ');
  return runs;
}

/* ------------------------------ tables ------------------------------ */

function cellBorders() {
  const b = { style: BorderStyle.SINGLE, size: 4, color: COLOR.tableLine };
  return { top: b, bottom: b, left: b, right: b };
}

function buildCell(text: string, isHeader: boolean): TableCell {
  const parts = text.split(/<br\s*\/?>/i);
  return new TableCell({
    borders: cellBorders(),
    margins: { top: 70, bottom: 70, left: 110, right: 110 },
    shading: isHeader ? { type: ShadingType.CLEAR, fill: COLOR.tableHead } : undefined,
    children: parts.map(
      (part) =>
        new Paragraph({
          spacing: { after: 0, line: 276 },
          children: runsFromInline(part.trim(), { bold: isHeader }, SIZE.table),
        })
    ),
  });
}

function buildTable(header: string[], rows: string[][]): Table {
  const cols = header.length;
  const normalise = (r: string[]) => Array.from({ length: cols }, (_, c) => r[c] ?? '');
  return new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: [
      new TableRow({ tableHeader: true, cantSplit: true, children: header.map((c) => buildCell(c, true)) }),
      ...rows.map((r) => new TableRow({ cantSplit: true, children: normalise(r).map((c) => buildCell(c, false)) })),
    ],
  });
}

/* ------------------------------ document ---------------------------- */

const HEADING_LEVELS = [
  HeadingLevel.HEADING_1,
  HeadingLevel.HEADING_2,
  HeadingLevel.HEADING_3,
  HeadingLevel.HEADING_4,
  HeadingLevel.HEADING_5,
];

function indentFor(level: number) {
  return { left: 400 + level * 360, hanging: 280 };
}

function listLevels(ordered: boolean) {
  const bullets = ['•', '◦', '▪'];
  const formats = [LevelFormat.DECIMAL, LevelFormat.LOWER_LETTER, LevelFormat.LOWER_ROMAN];
  const texts = ['%1.', '%2.', '%3.'];
  return [0, 1, 2].map((level) => ({
    level,
    format: ordered ? formats[level] : LevelFormat.BULLET,
    text: ordered ? texts[level] : bullets[level],
    alignment: AlignmentType.LEFT,
    style: { paragraph: { indent: indentFor(level) } },
  }));
}

export async function markdownToDocxBlob(
  rawMarkdown: string,
  title: string,
  subtitle?: string
): Promise<Blob> {
  const markdown = cleanMarkdown(rawMarkdown);
  const blocks = parseBlocks(markdown);

  // Map markdown heading levels onto Word heading styles, starting at Heading 1
  // for the highest level that is actually used in this document.
  const minLevel = blocks.reduce(
    (min, b) => (b.type === 'heading' ? Math.min(min, b.level ?? 6) : min),
    6
  );

  const out: (Paragraph | Table)[] = [
    new Paragraph({ heading: HeadingLevel.TITLE, children: [new TextRun({ text: title })] }),
  ];
  if (subtitle) {
    out.push(
      new Paragraph({
        spacing: { after: 200 },
        children: [new TextRun({ text: subtitle, italics: true, color: COLOR.muted, size: SIZE.body })],
      })
    );
  }

  let orderedInstance = 0;

  for (const block of blocks) {
    switch (block.type) {
      case 'heading': {
        const idx = Math.min(Math.max((block.level ?? 1) - minLevel, 0), HEADING_LEVELS.length - 1);
        out.push(
          new Paragraph({
            heading: HEADING_LEVELS[idx],
            children: [new TextRun({ text: (block.text ?? '').replace(/\*\*/g, '').replace(/`/g, '') })],
          })
        );
        break;
      }
      case 'p':
        out.push(new Paragraph({ spacing: { after: GAP.para }, children: runsFromInline(block.text ?? '') }));
        break;
      case 'quote':
        out.push(
          new Paragraph({
            spacing: { after: GAP.para },
            indent: { left: 360 },
            border: { left: { style: BorderStyle.SINGLE, size: 18, color: COLOR.codeBar, space: 10 } },
            children: runsFromInline(block.text ?? '', { color: COLOR.muted }),
          })
        );
        break;
      case 'math':
        out.push(
          new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: { before: 60, after: GAP.para },
            children: [new TextRun({ text: latexToText(block.text ?? ''), italics: true, size: SIZE.body })],
          })
        );
        break;
      case 'list': {
        const items = block.items ?? [];
        if (block.ordered) orderedInstance += 1;
        items.forEach((item, n) => {
          const isLast = n === items.length - 1;
          out.push(
            new Paragraph({
              numbering: block.ordered
                ? { reference: 'numbered', level: item.level, instance: orderedInstance }
                : { reference: 'bullets', level: item.level },
              spacing: { after: isLast ? GAP.listEnd : GAP.listItem },
              children: runsFromInline(item.text),
            })
          );
        });
        break;
      }
      case 'code': {
        const lines = (block.lines ?? []).map((l) => l.replace(/\t/g, '    '));
        if (!lines.length) break;
        lines.forEach((codeLine, n) => {
          const first = n === 0;
          const last = n === lines.length - 1;
          out.push(
            new Paragraph({
              shading: { type: ShadingType.CLEAR, fill: COLOR.codeBg },
              border: { left: { style: BorderStyle.SINGLE, size: 18, color: COLOR.codeBar, space: 8 } },
              indent: { left: 200 },
              keepLines: true,
              keepNext: !last,
              spacing: { before: first ? 80 : 0, after: last ? GAP.para + 40 : 0, line: 252, lineRule: LineRuleType.AUTO },
              children: [new TextRun({ text: codeLine === '' ? ' ' : codeLine, font: MONO, size: SIZE.code })],
            })
          );
        });
        break;
      }
      case 'table':
        if (block.header && block.rows) {
          out.push(buildTable(block.header, block.rows));
          // a thin, fixed-height gap so the next block does not touch the table
          out.push(new Paragraph({ spacing: { before: 0, after: 0, line: 160, lineRule: LineRuleType.EXACT }, children: [] }));
        }
        break;
      case 'hr':
        out.push(
          new Paragraph({
            spacing: { before: 120, after: 200 },
            border: { bottom: { style: BorderStyle.SINGLE, size: 6, color: COLOR.rule, space: 1 } },
            children: [],
          })
        );
        break;
    }
  }

  const headingStyle = (size: number, before: number, after: number, border = false) => ({
    run: { font: FONT, size, bold: true, color: COLOR.heading },
    paragraph: {
      keepNext: true,
      keepLines: true,
      spacing: { before, after },
      ...(border ? { border: { bottom: { style: BorderStyle.SINGLE, size: 6, color: COLOR.rule, space: 3 } } } : {}),
    },
  });

  const doc = new Document({
    title,
    creator: 'Marginalia',
    numbering: {
      config: [
        { reference: 'bullets', levels: listLevels(false) },
        { reference: 'numbered', levels: listLevels(true) },
      ],
    },
    styles: {
      default: {
        document: {
          run: { font: FONT, size: SIZE.body },
          paragraph: { spacing: { line: 300 } },
        },
        title: {
          run: { font: FONT, size: SIZE.title, bold: true, color: COLOR.heading },
          paragraph: { spacing: { before: 0, after: 120 } },
        },
        heading1: headingStyle(SIZE.h1, 360, 140, true),
        heading2: headingStyle(SIZE.h2, 300, 120),
        heading3: headingStyle(SIZE.h3, 240, 100),
        heading4: headingStyle(SIZE.h4, 200, 80),
        heading5: headingStyle(SIZE.h5, 160, 60),
      },
    },
    sections: [
      {
        properties: {},
        footers: {
          default: new Footer({
            children: [
              new Paragraph({
                alignment: AlignmentType.CENTER,
                children: [new TextRun({ children: [PageNumber.CURRENT], size: 18, color: COLOR.muted, font: FONT })],
              }),
            ],
          }),
        },
        children: out,
      },
    ],
  });

  return Packer.toBlob(doc);
}
