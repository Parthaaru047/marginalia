import type { NextRequest } from 'next/server';
import { GoogleGenAI, Type } from '@google/genai';
import type { GenerateContentConfig } from '@google/genai';
import { createClient } from '@supabase/supabase-js';
import { getGeminiModel } from '@/lib/gemini-model';

export const runtime = 'nodejs';
export const maxDuration = 300;

// Default model for the Gemini free tier, shared with /api/test-key.
// Override with GEMINI_MODEL. If a model is unavailable for a key,
// FALLBACK_MODELS are tried in order, and if none of those work the
// route asks Google which models the key can use.
const MODEL = getGeminiModel();
const FALLBACK_MODELS = [
  'gemini-3.1-flash-lite',
  'gemini-3.5-flash',
  'gemini-2.5-flash-lite',
  'gemini-2.5-flash',
];

// Long, in-depth notes need plenty of room or they get cut off mid-way.
const MAX_OUTPUT_TOKENS = 16384;

const DEPTH_GUIDE: Record<string, string> = {
  brief:
    'Create a compact, high-accuracy revision sheet of about 400-700 words. Cover only the most important and most examinable concepts. Include precise definitions, one fully worked example, and likely exam questions. Do not pad or add low-value material.',

  standard:
    'Create complete, accurate revision notes of about 1000-1600 words that allow a student to revise the entire topic in one sitting. Define all important terms, explain the reasoning, state assumptions and limitations, include at least three self-contained solved examples, and cover likely exam questions.',

  detailed:
    'Create exhaustive, accurate study notes of about 2200-3500 words for the stated topic. Include complete theory, derivations or procedures where relevant, assumptions and limitations, multiple worked examples from basic to exam level, comparisons, edge cases, common mistakes, and practice questions with concise model answers. Prioritise correctness, precision and clarity over length.',
};

const TONE_GUIDE: Record<string, string> = {
  simple:
    'Explain like a patient, precise teacher. Use plain language, everyday analogies only when they are accurate, define every technical term on first use, and assume no prior knowledge. Build intuition first, then give the formal definition. Prefer short, clear sentences.',

  exam: 'Write precise exam-focused notes. Use textbook-quality definitions that can be reproduced in an answer, bold the key terms examiners look for, use marks-scoring phrasing, and include short "How to answer in the exam" cues for 2, 5 and 10 mark questions. Do not sacrifice accuracy for memorability.',
};

function buildNotePrompt(input: {
  subject: string;
  unit: string;
  topic: string;
  depth: string;
  tone: string;
  course: string;
  semester: string;
  syllabusExcerpt: string;
}): string {
  const level =
    input.course || input.semester
      ? `The student is in ${input.course || 'a university course'}${
          input.semester ? `, semester ${input.semester}` : ''
        }. Match the syllabus, terminology, notation and difficulty of a university course at this level.`
      : 'Assume a typical undergraduate university course.';

  return `You are a careful university professor, subject-matter expert, and exam coach.

Your priority is ACCURACY first, then clarity, then completeness.

CONTEXT
- Subject: ${input.subject}
- Unit: ${input.unit}
- Topic: ${input.topic}
- ${level}
${input.syllabusExcerpt ? `- Relevant syllabus text:\n"""\n${input.syllabusExcerpt.slice(0, 6000)}\n"""` : ''}

TASK
Write accurate, exam-oriented study notes for the topic "${input.topic}".

ACCURACY RULES
- State only established, widely accepted theory appropriate to the stated course level.
- Define every technical term precisely before using it.
- State assumptions, conditions, units, notation and limitations whenever they affect correctness.
- For every formula, define every symbol and state when the formula applies.
- For derivations, show the logical steps; do not skip a step that a student would need to understand.
- Write your own worked examples with realistic, self-consistent values. Recalculate before giving the final answer.
- Do not invent references, citations, dates, research findings, experimental results, laws, constants or statistics.
- If a fact is uncertain, disputed, version-dependent, or not clearly supported by standard theory, omit it.
- Do not present a simplified explanation as if it were the full formal theory.
- If a topic has multiple conventions, state the convention being used.
- Do not confuse similar terms; explicitly explain the difference when students commonly mix them up.
- Do not claim that something "always" happens unless it is universally true under the stated assumptions.

NOTATION RULES
- Write ALL mathematical formulas and equations using LaTeX syntax so they render correctly as typeset math.
- Use inline math with single dollar signs: $E = mc^2$ or $\\frac{d}{dx}x^n = nx^{n-1}$.
- Use display math (centered on its own line) with double dollar signs:
  $\\int_0^1 x^2 \\, dx = \\frac{1}{3}$
- Use \\frac for fractions, _ for subscripts, ^ for superscripts, \\sqrt for roots, \\sum, \\int, \\lim, \\prod for operators.
- Use \\cdot for multiplication dots, \\times for cross products, \\pm for plus-minus, \\leq \\geq for inequalities.
- Use Greek letters directly: \\alpha, \\beta, \\theta, \\lambda, \\sigma, etc.
- For Boolean algebra and digital logic, use proper notation:
  - AND: $A \\cdot B$ or $AB$
  - OR: $A + B$
  - NOT (complement): $\\overline{A}$ (use \\overline, never write A' or bar{A} or Ā in math)
  - XOR: $A \\oplus B$
  - NAND: $\\overline{A \\cdot B}$
  - NOR: $\\overline{A + B}$
  - XNOR: $\\overline{A \\oplus B}$
- Define every symbol in plain text below the formula.
- State the conditions under which each formula applies.
- Use Markdown tables for comparisons and truth tables, not for equations.
- If no formula applies, omit the Formulas section entirely; do not write filler explaining why.

DEPTH
${DEPTH_GUIDE[input.depth] ?? DEPTH_GUIDE.standard}

TONE
${TONE_GUIDE[input.tone] ?? TONE_GUIDE.simple}

STRUCTURE
Use GitHub-flavoured Markdown with exactly these ## headings, in this order. Use ### for sub-headings inside sections.
If a section genuinely does not apply to this topic, omit it entirely — do not write filler like "no diagram applies" or "no formula needed".

## Overview
Explain what the topic is, why it matters, and where it fits within the unit. Use 2-4 sentences.

## Key concepts
Give precise, exam-ready definitions of every important term. Bold each key term on first use.

## Detailed explanation
Explain every concept step by step:
- Intuition first.
- Formal definition or rule next.
- Working, derivation, procedure or mechanism where relevant.
- Conditions, assumptions and limitations.
- Advantages, disadvantages and comparisons where relevant.
Use Markdown tables to compare similar ideas. Every table must have a header row.

## Worked examples
Include exactly 3 solved examples (1 for brief), ordered from easy to exam-level.
For each example use this structure with bold labels:
1. **Question:** State the question clearly and completely.
2. **Given:** List all given information, values, and conditions.
3. **Method:** Identify the method, formula, or approach to use.
4. **Steps:** Show every required step, one per line, with the calculation or logic shown.
5. **Verification:** Verify or sanity-check the result — recalculate, substitute back, or check against known results.
6. **Final answer:** State the final answer clearly with correct units, if applicable.
Each example must be self-contained and arithmetically or logically correct.

## Formulas and diagrams
- List every important formula using LaTeX display math ($...$).
- Define every symbol below each formula.
- State the conditions under which each formula applies.
- For Boolean algebra and digital logic topics, include relevant truth tables as Markdown tables with header-row shading.
- When the topic involves a process, hierarchy, flow, state machine, or structured relationship, include ONE Mermaid diagram in a fenced code block with the language tag `mermaid`:
  - Use `flowchart TD` for processes and algorithms, `stateDiagram-v2` for lifecycle/state topics, `erDiagram` for database topics, `mindmap` for taxonomies of concepts.
  - Keep diagrams under 15 nodes; use short node labels; validate syntax carefully.
  - The diagram must add understanding that prose alone does not.
- If this topic has no formulas or diagrams, omit this section entirely.

## Common exam questions
Include 6-8 likely questions (3-4 for brief), with varied mark values.
For each question:
1. State the question.
2. Add a mark label in bold, e.g., **[5 marks]** or **[2 marks]**.
3. Provide a concise, exam-ready model answer that would earn full marks.
4. Keep the answer proportional to the marks — short for 2 marks, detailed for 10 marks.

## Common mistakes
List 4-6 specific, common mistakes students make on this topic, and briefly explain how to avoid each one.
Format as a bullet list with the mistake in bold and the correction after it.

## Quick revision
Provide 6-10 one-line memory hooks for last-minute revision. Each line should be a complete, self-contained fact or rule.

OUTPUT RULES
- Return raw GitHub-flavoured Markdown only.
- Do not wrap the entire response in a code block.
- Output only the notes. No introduction, no closing remarks, no mention of AI, prompts, or instructions.
- Do not skip any required section that applies to this topic.
- Do not add filler, repeated explanations, or generic advice.
- Omit sections that genuinely do not apply, but never write filler explaining the omission.
- Stay strictly within "${input.topic}". Do not cover unrelated topics from the unit.
- Finish every sentence and section completely. No truncated or incomplete text.

FINAL CHECK
Before responding, internally verify that:
- Every definition is precise.
- Every formula has defined symbols and stated conditions.
- Every worked example is self-contained and arithmetically or logically correct — recheck all calculations.
- Every truth table, conversion, and Boolean identity is verified before writing it.
- Every exam question has a mark label and a model answer.
- Every claim is supported by standard theory or the provided syllabus.
- No unsupported fact, citation, date, statistic or reference has been invented.
- No LaTeX is left as raw text — all math is wrapped in $...$ or $...$.
- Every diagram fence is tagged `mermaid` and uses valid Mermaid syntax.
- No section is truncated or left empty.
- The response stays strictly within "${input.topic}".`;
}

const EXTRACT_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    subject: {
      type: Type.STRING,
      description:
        'The academic subject name, using the most specific name supported by the syllabus.',
    },
    units: {
      type: Type.ARRAY,
      description:
        'Every examination unit in the original syllabus order. Do not omit or invent units.',
      items: {
        type: Type.OBJECT,
        properties: {
          name: {
            type: Type.STRING,
            description:
              'Clean unit title, preserving the original unit number and wording where possible.',
          },
          topics: {
            type: Type.ARRAY,
            description:
              'Individual examinable topics within the unit, in syllabus order. Do not merge unrelated topics.',
            items: { type: Type.STRING },
          },
        },
        required: ['name', 'topics'],
      },
    },
  },
  required: ['subject', 'units'],
};

function buildExtractPrompt(syllabus: string): string {
  return `Extract the academic subject and every examination unit and topic from the syllabus below.

RULES
- Preserve the original syllabus order.
- Include every unit, even if its title is abbreviated or inconsistently formatted.
- Split each unit into individual examinable topics; do not merge unrelated topics.
- Remove page numbers, headers, footers, repeated text, and OCR/formatting artifacts.
- If the subject name is not explicitly stated, use the most specific subject name supported by the syllabus.
- Do not add units or topics that are not supported by the syllabus text.
- Do not include commentary, explanations, Markdown, or text outside the JSON object.

Syllabus text:
"""
${syllabus.slice(0, 40000)}
"""`;
}

function buildVerificationPrompt(input: {
  subject: string;
  topic: string;
  draft: string;
}): string {
  return `You are a strict academic fact-checker, subject-matter expert, and examiner.

Check and correct the following study notes for the topic "${input.topic}" in ${input.subject}.

CHECK FOR
1. Incorrect facts, definitions, formulas, dates, constants or terminology.
2. Incorrect, incomplete, misleading or fabricated derivations.
3. Arithmetic or logical errors in worked examples — recheck every calculation.
4. Missing assumptions, units, conditions or limitations.
5. Claims that are too absolute or not supported by standard theory.
6. Content outside the topic "${input.topic}".
7. Generic filler that does not help exam preparation.
8. Raw LaTeX left as plain text instead of being wrapped in $...$ or $...$.
9. Missing mark labels on exam questions, or model answers that are not proportional to the marks.
10. Truncated or incomplete sentences or sections.
11. Incorrect Boolean notation — ensure NAND is $\\overline{A \\cdot B}$, NOR is $\\overline{A + B}$, XNOR is $\\overline{A \\oplus B}$, complement is $\\overline{A}$.

RULES
- Correct every clear factual, conceptual, formula or calculation error.
- Remove or clearly flag unsupported claims.
- Preserve the original Markdown structure and headings.
- Keep the notes exam-oriented, precise and concise.
- Do not add references, citations, dates or facts that you cannot verify.
- Do not invent new content unless it is necessary to correct an error.
- Return raw GitHub-flavoured Markdown only.
- Do not wrap the response in a code block.
- Return only the corrected final Markdown notes.

DRAFT NOTES:
"""
${input.draft.slice(0, 60000)}
"""`;
}

interface GenerateBody {
  mode: 'extract' | 'note' | 'verify';
  subject?: string;
  unit?: string;
  topic?: string;
  depth?: string;
  tone?: string;
  course?: string;
  semester?: string;
  syllabusExcerpt?: string;
  syllabusText?: string;
  draft?: string;
}

function errorResponse(message: string, status: number) {
  return new Response(JSON.stringify({ error: message }), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

// Asks Google which models this key can actually call, so the route keeps
// working even when model names change or a key has limited access.
async function discoverModels(
  ai: GoogleGenAI,
  exclude: Set<string>
): Promise<string[]> {
  const found: string[] = [];
  try {
    const pager = await ai.models.list();
    for await (const m of pager) {
      const name = (m.name ?? '').replace(/^models\//, '');
      const actions = m.supportedActions ?? [];
      if (!/^gemini-.*flash/i.test(name)) continue;
      if (/tts|image|live|audio|embedding|transcribe|robotics|computer|-exp/i.test(name)) continue;
      if (actions.length && !actions.includes('generateContent')) continue;
      if (!exclude.has(name)) found.push(name);
    }
  } catch (err) {
    console.error('Model discovery failed:', err);
  }
  // Prefer lite models (cheapest on the free tier), then newest names.
  return found
    .sort(
      (a, b) =>
        Number(/lite/.test(b)) - Number(/lite/.test(a)) || b.localeCompare(a)
    )
    .slice(0, 6);
}

export async function POST(req: NextRequest) {
  const apiKey = req.headers.get('x-gemini-key');

  if (!apiKey) {
    return errorResponse(
      'No Gemini API key was sent with this request. Add your key in Settings first.',
      401
    );
  }

  if (apiKey.length < 20 || apiKey.length > 200) {
    return errorResponse(
      'That API key does not look right. Get a free key at aistudio.google.com and paste the whole thing.',
      400
    );
  }

  const authHeader = req.headers.get('authorization') ?? '';
  const token = authHeader.replace('Bearer ', '');

  if (!token) {
    return errorResponse('Please sign in before generating notes.', 401);
  }

  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    { global: { headers: { Authorization: `Bearer ${token}` } } }
  );

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return errorResponse('Your session expired. Sign in again to continue.', 401);
  }

  let body: GenerateBody;

  try {
    body = (await req.json()) as GenerateBody;
  } catch {
    return errorResponse('The request could not be read. Please try again.', 400);
  }

  // Validate the mode and inputs BEFORE spending any quota.
  if (body.mode !== 'note' && body.mode !== 'extract' && body.mode !== 'verify') {
    return errorResponse('Unknown request type.', 400);
  }
  if (body.mode === 'note' && (!body.subject?.trim() || !body.topic?.trim())) {
    return errorResponse('A subject and topic are required to write notes.', 400);
  }
  if (body.mode === 'extract' && !body.syllabusText?.trim()) {
    return errorResponse('No syllabus text was provided.', 400);
  }
  if (body.mode === 'verify' && !body.draft?.trim()) {
    return errorResponse('No draft notes were provided to check.', 400);
  }

  if (body.mode === 'note') {
    const admin = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!
    );
    const { data: allowed, error: quotaError } = await admin.rpc(
      'rpc_consume_note_quota',
      { p_user_id: user.id }
    );

    if (quotaError || allowed !== true) {
      return errorResponse(
        'Monthly quota reached: you have used all 10 free note generations for this month. Upgrade to Pro for unlimited notes.',
        402
      );
    }
  }

  const ai = new GoogleGenAI({ apiKey });

  let prompt: string;
  let generationConfig: GenerateContentConfig;

  if (body.mode === 'extract') {
    prompt = buildExtractPrompt(body.syllabusText ?? '');
    generationConfig = {
      responseMimeType: 'application/json',
      responseSchema: EXTRACT_SCHEMA,
      temperature: 0,
      maxOutputTokens: MAX_OUTPUT_TOKENS,
    };
  } else if (body.mode === 'verify') {
    prompt = buildVerificationPrompt({
      subject: body.subject ?? '',
      topic: body.topic ?? '',
      draft: body.draft ?? '',
    });
    generationConfig = {
      temperature: 0.1,
      maxOutputTokens: MAX_OUTPUT_TOKENS,
    };
  } else {
    prompt = buildNotePrompt({
      subject: body.subject ?? '',
      unit: body.unit ?? '',
      topic: body.topic ?? '',
      depth: body.depth ?? 'standard',
      tone: body.tone ?? 'simple',
      course: body.course ?? '',
      semester: body.semester ?? '',
      syllabusExcerpt: body.syllabusExcerpt ?? '',
    });
    generationConfig = {
      temperature: 0.4,
      maxOutputTokens: MAX_OUTPUT_TOKENS,
    };
  }

  let stream: Awaited<ReturnType<typeof ai.models.generateContentStream>> | null =
    null;
  let usedModel = MODEL;
  let lastErr: unknown;
  let fatal = false;

  const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
  const isUnavailable = (status?: number, message = '') =>
    status === 404 || /not found|not supported|unsupported/i.test(message);
  const isOverloaded = (status?: number, message = '') =>
    status === 503 || /overloaded|unavailable/i.test(message);

  const tryModels = async (models: string[]) => {
    for (const candidate of models) {
      for (let attempt = 0; attempt < 3; attempt++) {
        try {
          const s = await ai.models.generateContentStream({
            model: candidate,
            contents: prompt,
            config: generationConfig,
          });
          usedModel = candidate;
          return s;
        } catch (err) {
          lastErr = err;

          const status = (err as { status?: number }).status;
          const message = (err as { message?: string }).message ?? '';

          // Overloaded: retry the same model a couple of times, then move on.
          if (isOverloaded(status, message)) {
            if (attempt < 2) {
              await sleep(1500 * (attempt + 1));
              continue;
            }
            break;
          }

          // Model ID unavailable for this key: try the next model.
          if (isUnavailable(status, message)) break;

          // Anything else (bad key, rate limit, network): stop and report it.
          fatal = true;
          return null;
        }
      }
    }
    return null;
  };

  const tried = [MODEL, ...FALLBACK_MODELS.filter((m) => m !== MODEL)];
  stream = await tryModels(tried);

  // None of the known models worked: ask Google what this key can use.
  if (!stream && !fatal) {
    const lastStatus = (lastErr as { status?: number } | undefined)?.status;
    const lastMessage = (lastErr as { message?: string } | undefined)?.message ?? '';
    if (isUnavailable(lastStatus, lastMessage)) {
      const discovered = await discoverModels(ai, new Set(tried));
      if (discovered.length) {
        stream = await tryModels(discovered);
      }
    }
  }

  if (!stream) {
    const status = (lastErr as { status?: number } | undefined)?.status;
    const message = (lastErr as { message?: string } | undefined)?.message ?? '';

    if (/API key not valid|API_KEY_INVALID/i.test(message)) {
      return errorResponse(
        'Gemini rejected that API key. Go to Settings, remove the key, and paste a fresh one from aistudio.google.com.',
        401
      );
    }

    if (status === 429) {
      return errorResponse(
        'Your key hit Gemini’s free-tier rate cap. We are slowing down to stay within it — wait a minute and press Resume.',
        429
      );
    }

    if (status === 403) {
      return errorResponse(
        'Gemini refused that key. Make sure the Generative Language API is enabled for your key in Google AI Studio.',
        403
      );
    }

    if (/not found|not supported|unsupported/i.test(message) || status === 404) {
      console.error('No usable Gemini model for this key:', { status, message });
      return errorResponse(
        'None of the Gemini models we tried are available for your key. Create a fresh key at aistudio.google.com/apikey (choose "Create API key in new project"), paste it in Settings, and try again.',
        400
      );
    }

    if (status === 400) {
      return errorResponse(
        'Gemini could not process this request. Try again, or use a lower depth.',
        400
      );
    }

    console.error('Gemini request failed:', { status, message, model: MODEL });

    if (status === 503 || /overloaded|unavailable/i.test(message)) {
      return errorResponse(
        'Gemini is overloaded right now. Wait about a minute and press Resume.',
        503
      );
    }

    return errorResponse(
      `Gemini error (${status ?? 'network'}): ${message.slice(0, 200) || 'no details'}`,
      502
    );
  }

  const activeStream = stream;
  const encoder = new TextEncoder();

  const readable = new ReadableStream({
    async start(controller) {
      let streamFailed = false;
      try {
        for await (const chunk of activeStream) {
          const text = chunk.text;
          if (text) controller.enqueue(encoder.encode(text));
        }
        controller.close();
      } catch (err) {
        streamFailed = true;
        const status = (err as { status?: number }).status;
        const message =
          status === 429
            ? 'rate_limited'
            : 'Gemini stopped the stream early. Try again, or use a lower depth.';

        controller.enqueue(encoder.encode(`\n\n[[error:${message}]]`));
        controller.close();
      }
      // The quota was consumed up-front; refund it when no note content was
      // produced so failed attempts never burn a free generation.
      if (streamFailed && body.mode === 'note') {
        const admin = createClient(
          process.env.NEXT_PUBLIC_SUPABASE_URL!,
          process.env.SUPABASE_SERVICE_ROLE_KEY!
        );
        await admin.rpc('rpc_refund_note_quota', { p_user_id: user.id });
      }
    },
  });

  return new Response(readable, {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Model': usedModel,
    },
  });
}