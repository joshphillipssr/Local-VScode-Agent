# Copilot Instructions — Local VS Code Agent

## Project Overview
A VS Code extension providing a chat interface powered by local LLMs (Ollama). Architecture: VS Code UI → Agent Orchestrator → LLM Runtime (swappable backend).

## Critical Architecture Patterns

### Three-Layer Separation
- **UI Layer** ([vscode-extension/src/extension.ts](../vscode-extension/src/extension.ts)): Commands, webview panels, user interactions
- **Logic Layer** ([contextBuilder.ts](../vscode-extension/src/contextBuilder.ts), [jobRunner.ts](../vscode-extension/src/jobRunner.ts)): Prompt assembly, context extraction, job orchestration
- **Backend Layer** ([agentClient.ts](../vscode-extension/src/agentClient.ts)): HTTP client for Ollama `/api/chat` endpoint

**Never** mix LLM runtime details into UI code. Keep backend swappable (future: vLLM, remote GPU).

### Agent Instructions System
The [agent/](../agent/) directory defines LLM behavior through version-controlled markdown files:
- [agent/system.md](../agent/system.md): Core identity and constraints
- [agent/coding.md](../agent/coding.md): TypeScript conventions and patterns
- [agent/security.md](../agent/security.md): Safety guardrails
- [agent/tools.md](../agent/tools.md): Tool definitions (Phase 2+)

These files are loaded and assembled into prompts by the orchestrator. See [docs/prompting.md](../docs/prompting.md) for the envelope structure.

## Development Workflows

### Build & Run
```bash
cd vscode-extension
npm install
npm run esbuild-watch  # Development
npm run vscode:prepublish  # Production build
```
Then press `F5` in VS Code to launch the extension host.

### Configuration
Settings are under `localAgent.*` namespace in [package.json](../vscode-extension/package.json):
- `localAgent.ollama.baseUrl` - Ollama endpoint (default: `http://localhost:11434`)
- `localAgent.ollama.model` - Model name (default: `deepseek-coder`)
- `localAgent.agent.timeout` - Request timeout in ms

### Logging
All extension actions log to the "Local Agent" OutputChannel. Use this for debugging and user visibility.

## Project-Specific Conventions

### TypeScript Style
- **Strict mode enabled** - All code must pass strict type checking
- **2-space indentation**, max 100 char lines
- **Error handling**: Always handle promise rejections, log to OutputChannel with context
- **File organization**: One exported type/function per file, keep under 300 lines
- See [agent/coding.md](../agent/coding.md) for complete rules

### Phase 1 Constraints
This is a **POC/MVP**. Current capabilities:
- ✅ Chat panel with code-aware responses
- ✅ POC job runner for document generation ([jobRunner.ts](../vscode-extension/src/jobRunner.ts))
- ✅ Context extraction (selection, active file path/content)
- ❌ **No file editing** (Phase 2)
- ❌ **No tool execution** (Phase 3)

### Context Building Rules
Defined in [contextBuilder.ts](../vscode-extension/src/contextBuilder.ts) and [docs/prompting.md](../docs/prompting.md):
1. **Selection First**: Include selected text prominently
2. **Active File Path**: Always included
3. **Bounded Content**: ~2KB preview of active file
4. Assembled into `[CONTEXT]` section with explicit headers

### Job Runner Pattern
The POC job runner ([jobRunner.ts](../vscode-extension/src/jobRunner.ts)) demonstrates a structured workflow:
1. Collect bounded repo context (max 30KB from specific files)
2. Create job spec as structured prompt
3. Call Ollama with timeout
4. Parse **JSON-only** response (no markdown, no explanation)
5. Validate file paths (must be under `docs/`)
6. Show confirmation dialog before writes
7. Log all actions to OutputChannel

This pattern is the template for future job-based workflows.

## Integration Points

### Ollama HTTP Client
[agentClient.ts](../vscode-extension/src/agentClient.ts) uses `/api/chat` endpoint with streaming disabled. Request format:
```typescript
{
  model: string,
  messages: [{ role: 'system' | 'user', content: string }],
  stream: false
}
```
Response: `{ message: { content: string } }`

### Webview Communication
Chat panel in [extension.ts](../vscode-extension/src/extension.ts) uses postMessage protocol. The webview HTML is inlined with script/style CSP restrictions.

## Documentation Hierarchy
- [docs/gameplan.md](../docs/gameplan.md) - **Source of truth** for vision and roadmap
- [docs/architecture.md](../docs/architecture.md) - System design details
- [docs/prompting.md](../docs/prompting.md) - Prompt envelope and context rules
- [docs/models.md](../docs/models.md) - Model evaluations and setup notes
- [runtime/ollama/config.md](../runtime/ollama/config.md) - Phase 1 setup
- [runtime/future/vllm.md](../runtime/future/vllm.md) - Future migration path

## Common Tasks

**Adding a new command**: Register in [package.json](../vscode-extension/package.json) `contributes.commands`, implement handler in [extension.ts](../vscode-extension/src/extension.ts), add to `context.subscriptions`.

**Modifying agent behavior**: Edit markdown files in [agent/](../agent/). Changes take effect immediately (no rebuild).

**Changing Ollama model**: Update `localAgent.ollama.model` in VS Code settings, or run `ollama pull <model>` for new models.

**Adding context sources**: Extend [contextBuilder.ts](../vscode-extension/src/contextBuilder.ts) `buildContext()` method with new sections.
