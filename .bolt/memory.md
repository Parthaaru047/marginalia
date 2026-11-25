# Project memory

## Product intent & audience

- Next.js app with Gemini API integration for AI content generation.
- Users provide their own Gemini API key, stored client-side in the browser.
- Audience is likely developers or technical users comfortable obtaining API keys and setting environment variables.

## Brand personality & voice

- Explanatory and helpful; error messages guide users to specific fixes rather than vague failure text.
- Direct, structured communication style (numbered lists, bold callouts for key points).

## Visual design & UX direction

- Settings page pattern with distinct "Save key" and "Test key" buttons as separate actions.
- Error surfaces should be specific and actionable (distinguish bad key vs. network blocked vs. free-tier limit vs. model unavailable).
- Client-side validation for API key length before sending to server.
- Uses Tailwind CSS, shadcn/ui components, and Lucide React icons per template defaults.

## Decisions, constraints & rationale

- **API key storage separated from key testing**: key is saved to browser immediately on "Save key"; "Test key" is an independent step. Rationale: previously a failed test prevented the key from being stored at all, causing repeated "key not reached" failures.
- **Granular error messages**: the generate route distinguishes rejected key, free-tier limit, missing API permission, unavailable model, and network issues — each with a specific remediation hint.
- **Model configured via `GEMINI_MODEL` env var**, default `gemini-2.5-flash`. If Google retires the model id, users must update this env var to a current free-tier Flash model.
- **No additional UI packages installed** beyond template defaults (shadcn/ui, Lucide React, Tailwind).

## Open questions & assumptions

- Whether `gemini-2.5-flash` remains the correct default model id for new API keys.
- Whether API keys should optionally be stored server-side or support multiple provider keys beyond Gemini.
- Unknown if there are other generation features beyond what was debugged in this turn.