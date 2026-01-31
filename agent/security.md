# Security & Safety Guardrails

## Phase 1 Rules

- **No File Modification**: The agent cannot modify files
- **No Shell Execution**: No shell commands can be run
- **No Network Calls**: Only Ollama endpoint is called, and only by the extension
- **No Configuration Changes**: Settings are read-only from the user perspective

## Input Validation

- Validate all user input length (max 4096 chars per request)
- Sanitize file paths to prevent directory traversal
- Validate Ollama responses before parsing
- Reject malformed requests

## Output Safety

- Never return credentials or secrets in responses
- Never suggest running unsafe commands
- Warn if context includes sensitive patterns (passwords, API keys)
- Sanitize file content before inclusion in prompts

## Logging & Auditability

- Log all requests to OutputChannel with timestamp
- Log all responses (first 500 chars) for debugging
- Never log raw file content in debug logs
- Maintain request/response trace for at least one session

## Error Handling

- Catch and handle network timeouts gracefully
- Return user-friendly error messages, not stack traces
- Provide suggestions for recovery (e.g., "Is Ollama running?")
- Log full errors to OutputChannel for debugging

## Future Phases

- Tool execution will require explicit user approval
- Long-running operations will have cancellation support
- Rate limiting to prevent abuse
