# Prompting Strategy

## Prompt Envelope

The agent constructs a prompt with distinct roles:

```
[SYSTEM ROLE]
- Agent identity and constraints
- Loaded from agent/system.md
- Immutable for a session

[DEVELOPER ROLE]
- Repository-specific rules and conventions
- Loaded from agent/*.md (concatenated)
- Code style, architecture patterns
- Custom guardrails and tool rules

[CONTEXT ROLE]
- Dynamic per-request information
- Active file path
- Selected text (if any)
- Bounded file content (size-capped)
- Workspace summary (if applicable)

[USER ROLE]
- The actual user request/question
```

## Context Building Rules

### Phase 1 Priority Order

1. **Selection First**: If text is selected, include it prominently
2. **Active File Path**: Always include the current file path
3. **Bounded Content**: Optionally include up to ~2KB of active file content
4. **File Summary**: Brief summary of key files (deferred to Phase 2)

### Context Format

```
[SELECTED TEXT]
<text>

[ACTIVE FILE]
<path>

[FILE CONTENT (BOUNDED)]
<content preview>

[REQUEST]
<user message>
```

## Instruction Loading

The agent loads instructions in this order:

1. Load `agent/system.md` → System role
2. Load all files in `agent/` (system.md, coding.md, security.md, tools.md) → Developer role
3. Build dynamic context → Context role
4. Append user request → User role
5. Send combined prompt to LLM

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
