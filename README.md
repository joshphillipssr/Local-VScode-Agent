# Local VS Code Agent

A **code-aware AI assistant** that runs inside VS Code, powered by local or self-hosted LLMs (starting with Ollama).

## Features

🤖 **Chat with Local LLMs**: Interact with code models running on your machine  
📝 **Repo-Aware**: Understands your repository context and active file  
⚙️ **Configurable**: Choose your LLM, backend, and endpoint  
🔒 **Privacy First**: Everything runs locally; no cloud dependency  
🧩 **Modular**: Clean separation of UI, orchestration, and backend

## Quick Start

### Prerequisites

- VS Code 1.90+
- [Ollama](https://ollama.ai) installed and running
- A supported model (e.g., `deepseek-coder`, `qwen2.5-coder`)

The extension uses Ollama's `/api/chat` endpoint for inference.

### Installation

1. **Install Ollama**:

   ```bash
   # From https://ollama.ai
   # Then pull a model:
   ollama pull deepseek-coder
   
   # Start the server:
   ollama serve
   ```

2. **Install the Extension**:
   - Open VS Code
   - Run: `Cmd+Shift+P` → "Extensions: Install from VSIX"
   - Select the built extension (or install in development mode)

3. **Configure** (optional):
   - Open VS Code settings
   - Search for "Local Agent"
   - Set `baseUrl` and `model` if different from defaults

4. **Start Chatting**:
   - Open any file
   - Run: `Cmd+Shift+P` → "Local Agent: Ask"
   - Type your question

## Architecture

```text
VS Code UI (Webview)
        ↓
Extension (Command Handler, Context Builder)
        ↓
Agent Client (HTTP → Ollama)
        ↓
Local LLM (Ollama)
```

See [docs/architecture.md](docs/architecture.md) for details.

## Documentation

- [Gameplan](docs/gameplan.md) — Overall vision and roadmap
- [Architecture](docs/architecture.md) — System design
- [Prompting Strategy](docs/prompting.md) — Prompt envelope and context building
- [Model Selection](docs/models.md) — Model evaluations and setup
- [Agent Instructions](agent/) — Behavior rules and constraints

### Runtime Configuration

- [Ollama Config](runtime/ollama/config.md) — Phase 1 setup
- [vLLM Migration](runtime/future/vllm.md) — Future scaling path

## Development

### Setup

```bash
cd vscode-extension
npm install
```

### Build

```bash
# Watch mode (for development)
npm run esbuild-watch

# Production build
npm run vscode:prepublish
```

### Run

1. Open the extension folder in VS Code
2. Press `F5` to launch the debug extension host
3. Run "Local Agent: Ask" command in the debug window

## Phase 1 (MVP) Capabilities

✅ Chat panel interface  
✅ Code-aware context (selection, file path, content preview)  
✅ Ollama HTTP integration  
✅ Configurable endpoint and model  
✅ Error handling and logging  

## Phase 2+ Roadmap

🔮 File editing (diff-based suggestions)  
🔮 Tool calling (git, filesystem, with user approval)  
🔮 Multi-turn conversation state  
🔮 Prompt caching for efficiency  
🔮 Advanced context aggregation  

## Configuration

Add to your VS Code `settings.json`:

```json
{
  "localAgent.ollama.baseUrl": "http://localhost:11434",
  "localAgent.ollama.model": "deepseek-coder",
  "localAgent.agent.timeout": 60000
}
```

## Troubleshooting

**Q: "Network error: Unable to reach Ollama"**  
A: Make sure Ollama is running (`ollama serve`) on the configured base URL.

**Q: "Model not found"**  
A: Pull the model first: `ollama pull deepseek-coder`

**Q: Chat is slow**  
A: Model inference depends on your hardware. Smaller models are faster but less capable.

## Contributing

This is a Phase 1 MVP. Future contributions welcome! See [docs/gameplan.md](docs/gameplan.md) for the roadmap.

## License

MIT
