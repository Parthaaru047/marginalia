import { describe, it, expect } from 'vitest';
import { cleanMarkdown, demoteHeadings } from '@/lib/clean-markdown';
import { combineNotes } from '@/lib/export-client';

describe('cleanMarkdown', () => {
  it('normalises CRLF and strips zero-width characters', () => {
    const input = 'a\uFEFF\r\nb\u00A0c';
    const out = cleanMarkdown(input);
    expect(out).toBe('a\nb c');
  });

  it('unwraps a whole answer wrapped in a ```markdown fence', () => {
    const input = '```markdown\n# Title\n\nBody text here.\n```';
    expect(cleanMarkdown(input)).toBe('# Title\n\nBody text here.');
  });

  it('closes an unclosed fence so later prose is not swallowed', () => {
    const input = '```python\nprint(1)\n\nAfter code.';
    const out = cleanMarkdown(input);
    expect(out).toContain('print(1)');
    expect(out).toContain('After code.');
    expect(out.endsWith('```')).toBe(true);
  });

  it('keeps blank line between list item and nested item but preserves level', () => {
    const input = '- parent\n\n  - child\n- parent2';
    const out = cleanMarkdown(input);
    expect(out).toContain('- parent');
    expect(out).toContain('  - child');
  });

  it('normalises heading spacing and bold wrappers', () => {
    expect(cleanMarkdown('##  **Bold heading**  ##').trim()).toBe('## Bold heading');
  });

  it('is idempotent', () => {
    const input = '# T\n\n- a\n- b\n\n```js\ncode()\n```\n\ntail';
    expect(cleanMarkdown(cleanMarkdown(input))).toBe(cleanMarkdown(input));
  });
});

describe('demoteHeadings', () => {
  it('pushes headings down but leaves code fences untouched', () => {
    const md = '# Title\n\n```md\n# not a heading\n```';
    const out = demoteHeadings(md, 2);
    expect(out).toMatch(/^### Title/);
    expect(out).toContain('# not a heading');
  });
});

describe('combineNotes', () => {
  it('adds subject and unit headings once, in order', () => {
    const { markdown } = combineNotes([
      { title: 'A', content: 'a-content', subjectName: 'S', unitName: 'U1' },
      { title: 'B', content: 'b-content', subjectName: 'S', unitName: 'U1' },
      { title: 'C', content: 'c-content', subjectName: 'S', unitName: 'U2' },
    ]);
    expect(markdown).toContain('# S');
    expect(markdown).toContain('## U1');
    expect(markdown).toContain('## U2');
    expect(markdown.indexOf('# S')).toBeLessThan(markdown.indexOf('## U2'));
  });

  it('demotes note headings so they nest under unit headings', () => {
    const { markdown } = combineNotes([
      { title: 'T', content: '# Deep\n\nbody', subjectName: 'S', unitName: 'U' },
    ]);
    // Note body arrives after the title heading; demoteHeadings(2) turns its
    // h1 ("# Deep") into h3 ("### Deep"), nesting under the unit's "## U".
    expect(markdown).toContain('### Deep');
  });
});
