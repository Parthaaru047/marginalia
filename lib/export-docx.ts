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
} from 'docx';

interface Block {
  type:
    | 'h1'
    | 'h2'
    | 'h3'
    | 'p'
    | 'ul'
    | 'ol'
    | 'code'
    | 'hr'
    | 'math'
    | 'table';
  lines: string[];
  rows?: string[][];
  header?: string[];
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
    .slice(1, -1)
    .split('|')
    .map((cell) => cell.trim());
}

function parseBlocks(markdown: string): Block[] {
  const blocks: Block[] = [];
  const lines = markdown.split('\n');
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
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
    if (line.trim().startsWith('$$')) {
      const mathContent = line.trim().slice(2);
      if (mathContent.endsWith('$$') && mathContent.length > 0) {
        blocks.push({ type: 'math', lines: [mathContent.slice(0, -2)] });
        i++;
        continue;
      }
      const math: string[] = [];
      if (mathContent) math.push(mathContent);
      i++;
      while (i < lines.length && !lines[i].includes('$$')) {
        math.push(lines[i]);
        i++;
      }
      if (i < lines.length) {
        const last = lines[i].split('$$')[0];
        if (last) math.push(last);
        i++;
      }
      blocks.push({ type: 'math', lines: [math.join('\n')] });
      continue;
    }
    if (/^#{1,3}\s/.test(line)) {
      const level = line.match(/^#+/)![0].length;
      blocks.push({
        type: level === 1 ? 'h1' : level === 2 ? 'h2' : 'h3',
        lines: [line.replace(/^#+\s*/, '')],
      });
      i++;
      continue;
    }
    if (/^(-{3,}|\*{3,})\s*$/.test(line)) {
      blocks.push({ type: 'hr', lines: [] });
      i++;
      continue;
    }
    // Markdown table: header row | separator row | data rows
    if (isTableRow(line) && i + 1 < lines.length && isTableSeparator(lines[i + 1])) {
      const header = parseTableRow(line);
      i += 2;
      const rows: string[][] = [];
      while (i < lines.length && isTableRow(lines[i])) {
        rows.push(parseTableRow(lines[i]));
        i++;
      }
      blocks.push({ type: 'table', lines: [], header, rows });
      continue;
    }
    if (/^[-*]\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^[-*]\s+/.test(lines[i])) {
        items.push(lines[i].replace(/^[-*]\s+/, ''));
        i++;
      }
      blocks.push({ type: 'ul', lines: items });
      continue;
    }
    if (/^\d+[.)]\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^\d+[.)]\s+/.test(lines[i])) {
        items.push(lines[i].replace(/^\d+[.)]\s+/, ''));
        i++;
      }
      blocks.push({ type: 'ol', lines: items });
      continue;
    }
    if (line.trim() === '') {
      i++;
      continue;
    }
    const para: string[] = [];
    while (
      i < lines.length &&
      lines[i].trim() !== '' &&
      !/^(```|#{1,3}\s|[-*]\s|\d+[.)]\s|-{3,}|\$\$)/.test(lines[i]) &&
      !(isTableRow(lines[i]) && i + 1 < lines.length && isTableSeparator(lines[i + 1]))
    ) {
      para.push(lines[i]);
      i++;
    }
    if (para.length) blocks.push({ type: 'p', lines: [para.join('\n')] });
  }
  return blocks;
}

function runsFromInline(text: string): TextRun[] {
  const runs: TextRun[] = [];
  const regex = /(\*\*[^*]+\*\*|`[^`]+`|\$\$[^$]+\$\$|\$[^$]+\$)/g;
  let last = 0;
  let m: RegExpExecArray | null;
  while ((m = regex.exec(text))) {
    if (m.index > last) {
      runs.push(new TextRun({ text: text.slice(last, m.index), size: 24 }));
    }
    const token = m[0];
    if (token.startsWith('**')) {
      runs.push(
        new TextRun({ text: token.slice(2, -2), bold: true, size: 24 })
      );
    } else if (token.startsWith('`')) {
      runs.push(
        new TextRun({
          text: token.slice(1, -1),
          font: 'Consolas',
          size: 22,
        })
      );
    } else if (token.startsWith('$$')) {
      runs.push(
        new TextRun({
          text: latexToText(token.slice(2, -2)),
          italics: true,
          size: 24,
        })
      );
    } else if (token.startsWith('$')) {
      runs.push(
        new TextRun({
          text: latexToText(token.slice(1, -1)),
          italics: true,
          size: 24,
        })
      );
    }
    last = m.index + token.length;
  }
  if (last < text.length) {
    runs.push(new TextRun({ text: text.slice(last), size: 24 }));
  }
  if (runs.length === 0) runs.push(new TextRun({ text, size: 24 }));
  return runs;
}

function buildTable(header: string[], rows: string[][]): Table {
  const borderColor = 'B0B7C3';
  const headerShading = 'E8EBF3';

  const headerRow = new TableRow({
    tableHeader: true,
    children: header.map(
      (cell) =>
        new TableCell({
          shading: { type: ShadingType.CLEAR, fill: headerShading },
          borders: {
            top: { style: BorderStyle.SINGLE, size: 1, color: borderColor },
            bottom: { style: BorderStyle.SINGLE, size: 1, color: borderColor },
            left: { style: BorderStyle.SINGLE, size: 1, color: borderColor },
            right: { style: BorderStyle.SINGLE, size: 1, color: borderColor },
          },
          children: [
            new Paragraph({
              children: runsFromInline(cell),
            }),
          ],
        })
    ),
  });

  const dataRows = rows.map(
    (row) =>
      new TableRow({
        children: row.map(
          (cell) =>
            new TableCell({
              borders: {
                top: { style: BorderStyle.SINGLE, size: 1, color: borderColor },
                bottom: { style: BorderStyle.SINGLE, size: 1, color: borderColor },
                left: { style: BorderStyle.SINGLE, size: 1, color: borderColor },
                right: { style: BorderStyle.SINGLE, size: 1, color: borderColor },
              },
              children: [
                new Paragraph({
                  children: runsFromInline(cell),
                }),
              ],
            })
        ),
      })
  );

  return new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: [headerRow, ...dataRows],
  });
}

export async function markdownToDocxBlob(
  markdown: string,
  title: string,
  subtitle?: string
): Promise<Blob> {
  const children: Paragraph[] = [
    new Paragraph({
      heading: HeadingLevel.TITLE,
      children: [new TextRun({ text: title, bold: true })],
    }),
  ];
  if (subtitle) {
    children.push(
      new Paragraph({
        children: [
          new TextRun({ text: subtitle, italics: true, color: '5B6482', size: 22 }),
        ],
      })
    );
  }

  const blocks = parseBlocks(markdown);
  const sectionChildren: (Paragraph | Table)[] = [...children];

  for (const block of blocks) {
    switch (block.type) {
      case 'h1':
      case 'h2':
        sectionChildren.push(
          new Paragraph({
            heading: HeadingLevel.HEADING_1,
            spacing: { before: 240, after: 120 },
            children: block.lines.map((t) => new TextRun({ text: t, bold: true, size: 32 })),
          })
        );
        break;
      case 'h3':
        sectionChildren.push(
          new Paragraph({
            heading: HeadingLevel.HEADING_2,
            spacing: { before: 200, after: 100 },
            children: block.lines.map((t) => new TextRun({ text: t, bold: true, size: 28 })),
          })
        );
        break;
      case 'p':
        sectionChildren.push(
          new Paragraph({
            spacing: { after: 160, line: 320 },
            children: runsFromInline(block.lines[0]),
          })
        );
        break;
      case 'math':
        sectionChildren.push(
          new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: { before: 120, after: 160 },
            children: [
              new TextRun({
                text: latexToText(block.lines[0]),
                italics: true,
                size: 24,
              }),
            ],
          })
        );
        break;
      case 'table':
        if (block.header && block.rows) {
          sectionChildren.push(buildTable(block.header, block.rows));
          sectionChildren.push(new Paragraph({ spacing: { after: 120 }, children: [] }));
        }
        break;
      case 'ul':
        block.lines.forEach((item) =>
          sectionChildren.push(
            new Paragraph({
              bullet: { level: 0 },
              spacing: { after: 40 },
              children: runsFromInline(item),
            })
          )
        );
        sectionChildren.push(new Paragraph({ spacing: { after: 80 }, children: [] }));
        break;
      case 'ol':
        block.lines.forEach((item) =>
          sectionChildren.push(
            new Paragraph({
              numbering: { reference: 'numbered', level: 0 },
              spacing: { after: 40 },
              children: runsFromInline(item),
            })
          )
        );
        sectionChildren.push(new Paragraph({ spacing: { after: 80 }, children: [] }));
        break;
      case 'code':
        block.lines.forEach((codeLine) =>
          sectionChildren.push(
            new Paragraph({
              shading: { type: ShadingType.CLEAR, fill: 'F1F3F9' },
              spacing: { after: 0, line: 260 },
              children: [
                new TextRun({ text: codeLine, font: 'Consolas', size: 20 }),
              ],
            })
          )
        );
        sectionChildren.push(new Paragraph({ spacing: { after: 160 }, children: [] }));
        break;
      case 'hr':
        sectionChildren.push(
          new Paragraph({
            border: { bottom: { style: BorderStyle.SINGLE, size: 6, color: 'D5DAE8' } },
            spacing: { after: 200 },
            children: [],
          })
        );
        break;
    }
  }

  const doc = new Document({
    numbering: {
      config: [
        {
          reference: 'numbered',
          levels: [
            {
              level: 0,
              format: 'decimal',
              text: '%1.',
              alignment: AlignmentType.LEFT,
            },
          ],
        },
      ],
    },
    styles: {
      default: {
        document: {
          run: { font: 'Georgia', size: 24 },
        },
      },
    },
    sections: [
      {
        properties: {},
        children: sectionChildren,
      },
    ],
  });

  return Packer.toBlob(doc);
}
