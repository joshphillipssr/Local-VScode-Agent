# Local VS Code Agent Extension

VS Code extension that provides a chat interface powered by local/self-hosted LLMs via Ollama.

## Features

- 🤖 Chat with local LLM models
- 📝 Code-aware responses with repository context
- ⚙️ Configurable Ollama endpoint and model
- 🔒 Privacy-first: runs entirely on your machine

## Quick Start

1. Install Ollama: https://ollama.ai
2. Pull a model: `ollama pull deepseek-coder`
3. Start Ollama: `ollama serve`
4. Open VS Code command palette: `Cmd+Shift+P`
5. Run: **Local Agent: Ask**

## Configuration

Set in VS Code settings:

```json
{
  "localAgent.ollama.baseUrl": "http://localhost:11434",
  "localAgent.ollama.model": "deepseek-coder"
}
```

## Architecture

- **extension.ts**: Command handler and webview UI
- **agentClient.ts**: Ollama HTTP client
- **contextBuilder.ts**: Context extraction (selection, file path, content)

## Development

```bash
# Install dependencies
npm install

# Watch and compile
npm run esbuild-watch

# Build for distribution
npm run vscode:prepublish
```

## Phase 1 Limitations

- Chat-only interface (no inline edits)
- No file modification
- No tool execution
- Context includes selection, file path, and bounded content preview
