# Project memory

## Product intent & audience

- Next.js app with Gemini API integration for AI-generated educational notes.
- Notes organized hierarchically: **subject → unit → topic**, where topics follow a numbered syllabus order.
- Users provide their own Gemini API key, stored client-side in the browser.
- Audience is likely students or educators working with structured syllabus content; technical enough to obtain an API key and set env vars.

## Brand personality & voice

- Explanatory and helpful; error messages guide users to specific fixes rather than vague failure text.
- Direct, structured communication style (numbered lists, bold callouts for key points).

## Visual design & UX direction

- **Notes library** is the primary content surface, grouped by subject and unit.
- Settings page pattern with distinct "Save key" and "Test key" buttons as separate actions.
- Error surfaces should be specific and actionable (distinguish bad key vs. network blocked vs. free-tier limit vs. model unavailable).
- Client-side validation for API key length before sending to server.
- Uses Tailwind CSS, shadcn/ui components, and Lucide React icons per template defaults.

## Decisions, constraints & rationale

- **Notes library sort order (multi-level)**:
  - Subject level: subject with most recently generated notes floats to top.
  - Unit level (within a subject): unit with newest notes leads.
  - Topic level (within a unit): notes remain in syllabus topic order (topic 1 through N) — preserves an earlier ordering fix.
  - Rationale: users see freshest work first at the group level without disrupting in-unit reading order.
- **API key storage separated from key testing**: key saved to browser immediately on "Save key"; "Test key" is independent. Rationale: a failed test previously blocked storage, causing repeated "key not reached" failures.
- **Granular error messages**: the generate route distinguishes rejected key, free-tier limit, missing API permission, unavailable model, and network issues — each with a specific remediation hint.
- **Model configured via `GEMINI_MODEL` env var**, default `gemini-2.5-flash`. If Google retires the model id, users must update to a current free-tier Flash model.
- **No additional UI packages installed** beyond template defaults (shadcn/ui, Lucide React, Tailwind).

## Open questions & assumptions

- Whether `gemini-2.5-flash` remains the correct default model id for new API keys.
- Whether API keys should optionally be stored server-side or support multiple provider keys beyond Gemini.
- Full scope of generation features beyond notes is unknown; only notes library has been worked on so far.
- Whether "notes" are the only content type or if other AI-generated artifacts are planned.