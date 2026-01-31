# Copilot Instructions — Local VS Code Agent

## Project goal
Build a VS Code extension that provides a Copilot-like chat experience powered by a local/self-hosted LLM (start with Ollama). The extension should be modular so the backend can be swapped later (e.g., vLLM / remote GPU).

## Non-negotiables
- Prefer small, incremental commits and keep changes reviewable.
- Keep prompts and agent instructions explicit and version-controlled.
- Avoid overengineering: start with a chat panel + command-driven workflow; no inline autocomplete in MVP.
- Code must be readable and maintainable (types, error handling, clear naming).

## Architecture rules
- Separate concerns:
  - VS Code UI layer (webview/chat UI, commands)
  - Agent orchestration (prompt assembly, context building)
  - Model client (Ollama HTTP; future backends as adapters)
- Do not hardcode model details into prompt logic. Treat the LLM as an endpoint.

## Repo docs
- Use `docs/gameplan.md` as the source of truth.
- Add and maintain:
  - `docs/architecture.md`
  - `docs/prompting.md`
  - `docs/models.md`

## Implementation constraints
- TypeScript for VS Code extension.
- Provide a configurable setting for the Ollama base URL and model name.
- Log errors to an OutputChannel (e.g., “Local Agent”).

## Definition of Done (MVP)
- Command: “Local Agent: Ask” opens a chat panel
- Chat panel sends a request to Ollama and renders response
- Context includes:
  - selected text (if any)
  - active file path
  - optional: active file content (bounded)
- Repo instructions live under `/agent/*.md` (created in Phase 1)
