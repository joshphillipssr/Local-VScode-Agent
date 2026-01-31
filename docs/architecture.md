# Architecture

## Overview

The Local VS Code Agent follows a three-layer architecture:

```
┌─────────────────────────────────┐
│   VS Code Extension (UI Layer)  │
│   - Chat webview                │
│   - Commands & context          │
│   - OutputChannel logging       │
└──────────────┬──────────────────┘
               │
┌──────────────▼──────────────────┐
│ Agent Orchestrator (Logic Layer)│
│   - Prompt assembly             │
│   - Context building            │
│   - Instruction loading         │
│   - Request/response handling   │
└──────────────┬──────────────────┘
               │
┌──────────────▼──────────────────┐
│  LLM Runtime (Backend Layer)    │
│   - Ollama HTTP client          │
│   - Model configuration         │
│   - Error handling & retries    │
└─────────────────────────────────┘
```

## Components

### VS Code Extension (`vscode-extension/`)

- **extension.ts**: Entry point, command registration, webview panel management
- **agentClient.ts**: HTTP client for Ollama endpoint
- **contextBuilder.ts**: Extracts and formats context (selection, file path, content)

### Agent Instructions (`agent/`)

- **system.md**: Core agent behavior, identity, constraints
- **coding.md**: Code-specific conventions and patterns
- **security.md**: Safety guardrails, tool execution rules
- **tools.md**: Tool definitions and usage rules (deferred to Phase 2+)

### Runtime Configuration (`runtime/`)

- **ollama/config.md**: Ollama setup, model selection, environment
- **future/vllm.md**: vLLM and remote GPU migration path

## Phase 1 Scope

- Chat panel interface (no inline autocomplete)
- Manual command invocation ("Local Agent: Ask")
- Context extraction (selection, active file path)
- Ollama HTTP integration
- Configurable base URL and model name
- Error logging to OutputChannel

## Future Expansion

- File editing capabilities (Phase 2)
- Tool calling with user approval (Phase 3)
- Multiple backend support (vLLM, cloud GPU)
- Advanced context aggregation
