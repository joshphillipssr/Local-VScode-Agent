# Local VS Code Agent Extension

VS Code extension that provides a chat interface powered by local/self-hosted LLMs via Ollama.

## Features

- 🤖 Chat with local LLM models
- 📝 Code-aware responses with repository context
- ⚙️ Configurable Ollama endpoint and model
- 🔒 Privacy-first: runs entirely on your machine

## Quick Start

1. Install Ollama: [https://ollama.ai](https://ollama.ai)
2. Pull a model: `ollama pull deepseek-coder`
3. Start Ollama: `ollama serve`
4. Open VS Code command palette: `Cmd+Shift+P`
5. Run: **Local Agent: Ask**

## Commands

### Local Agent: Ask

Opens an interactive chat panel where you can ask questions about your code. The agent has access to:

- Currently selected text
- Active file path and content preview
- Repository agent instructions

### Local Agent: Run POC Job (Docs Pack)

**POC Feature**: Runs a single-shot job that instructs the LLM to generate a documentation pack.

**How it works:**

1. Collects repository context (docs, agent instructions, README)
2. Sends a job specification to Ollama instructing it to generate documentation
3. Parses the JSON response containing file paths and content
4. Validates that all files are under `docs/`
5. Shows a confirmation dialog listing files to write
6. Writes the generated files to disk

**Output:**

- Always generates `docs/poc-report.md` with codebase analysis
- May update `docs/architecture.md` and `docs/prompting.md`
- Logs all actions to the "Local Agent" output channel

**Scope (Phase 1):**
This is a proof-of-concept single-job runner. File generation only; no editing or tool execution.

## Configuration

Set in VS Code settings:

```json
{
  "localAgent.ollama.baseUrl": "http://localhost:11434",
  "localAgent.ollama.model": "deepseek-coder",
  "localAgent.agent.timeout": 60000
}
```

## Architecture

- **extension.ts**: Command handler and webview UI
- **agentClient.ts**: Ollama HTTP client (/api/chat)
- **contextBuilder.ts**: Context extraction (selection, file path, content)
- **jobRunner.ts**: POC job orchestration (context collection, validation, file writes)

## Development

```bash
# Install dependencies
npm install

# Watch and compile
npm run esbuild-watch

# Build for distribution
npm run vscode:prepublish
```

## Phase 1 Capabilities

- Chat interface with code-aware context
- POC documentation pack generation
- Ollama /api/chat integration
- No file editing, no tool calling
