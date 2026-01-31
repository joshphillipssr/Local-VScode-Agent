# VS Code Extension MVP Instructions

description: Implement MVP VS Code extension with Ollama chat
---

Implement MVP extension in vscode-extension/:
- package.json contribution points:
  - command: localAgent.ask
- src/extension.ts:
  - registers command
  - opens a Webview panel (simple chat UI acceptable)
  - uses OutputChannel for logging
- src/agentClient.ts:
  - Ollama HTTP client with configurable baseUrl + model
  - request/response types
  - robust error handling (timeouts, non-200)
- src/contextBuilder.ts:
  - extracts selected text and active editor file path
  - optionally includes bounded file content (size cap)
  - formats a structured prompt envelope

Keep prompt format stable and documented in docs/prompting.md.