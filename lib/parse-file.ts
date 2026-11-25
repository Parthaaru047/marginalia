'use client';

export interface ParsedDoc {
  text: string;
  fileName: string;
}

export async function parsePdf(file: File): Promise<string> {
  const pdfjs = await import('pdfjs-dist');
  pdfjs.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.mjs';
  const buffer = await file.arrayBuffer();
  const pdf = await pdfjs.getDocument({ data: buffer }).promise;
  const pages: string[] = [];
  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i);
    const content = await page.getTextContent();
    pages.push(
      content.items
        .map((item) => ('str' in item ? item.str : ''))
        .join(' ')
    );
  }
  return pages.join('\n\n');
}

export async function parseDocx(file: File): Promise<string> {
  const mammoth = await import('mammoth');
  const result = await mammoth.extractRawText({ arrayBuffer: await file.arrayBuffer() });
  return result.value;
}

export async function parseFile(file: File): Promise<ParsedDoc> {
  const name = file.name.toLowerCase();
  let text: string;
  if (name.endsWith('.pdf')) {
    text = await parsePdf(file);
  } else if (name.endsWith('.docx')) {
    text = await parseDocx(file);
  } else {
    throw new Error('That file type is not supported. Upload a PDF or DOCX, or paste the text instead.');
  }
  const cleaned = text.replace(/\s+\n/g, '\n').trim();
  if (cleaned.length < 40) {
    throw new Error(
      'We could not read enough text from that file. If it is a scanned copy, paste the syllabus text instead.'
    );
  }
  return { text: cleaned, fileName: file.name };
}
