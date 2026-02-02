# Prompting Strategy

## Prompt Envelope

The agent constructs a prompt with distinct roles. The system and developer instructions are sent as a single system message with explicit section headers, and the request context is sent as a user message:

```text
[SYSTEM]
<agent/system.md>

[DEVELOPER]
<agent/coding.md + agent/security.md + agent/tools.md>

[CONTEXT]
[SELECTED TEXT]
<text>

[ACTIVE FILE]
<path>

[FILE CONTENT PREVIEW]
<content preview>

[USER]
<user request>
```

## Context Building Rules

### Phase 1 Priority Order

1. **Selection First**: If text is selected, include it prominently
2. **Active File Path**: Always include the current file path
3. **Bounded Content**: Optionally include up to ~2KB of active file content
4. **File Summary**: Brief summary of key files (deferred to Phase 2)

### Context Format

```text
[CONTEXT]
[SELECTED TEXT]
<text>

[ACTIVE FILE]
<path>

[FILE CONTENT PREVIEW]
<content preview>

[USER]
<user message>
```

## Instruction Loading

The agent loads instructions in this order:

1. Load `agent/system.md` → System role
2. Load `agent/coding.md`, `agent/security.md`, `agent/tools.md` → Developer role (concatenated, omit missing/empty)
3. Build dynamic context → Context role
4. Append user request → User role
5. Send as chat messages: one system message containing `[SYSTEM]` + `[DEVELOPER]`, and one user message containing `[CONTEXT]` + `[USER]`

## Safety & Guardrails (Phase 1)

- No tool execution in Phase 1
- Respond with text/code generation only
- Log all requests to OutputChannel for auditability
- Validate Ollama response format
- Handle HTTP errors gracefully

## Future Extensions

- File-based tool usage (Phase 2+)
- Prompt caching for efficiency
- Multi-turn conversation state
- Tool execution with user approval
