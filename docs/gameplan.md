# Local VS Code Agent – Gameplan

## Purpose

Build a Copilot-like agent that runs **inside VS Code** but uses a **local or self-hosted LLM** (Ollama first, extensible later). The goal is strong repo awareness, custom instructions, and optional tool use, without being locked to GitHub Copilot’s cloud models.

---

## Guiding Principles

- **Local-first**: Default to running models locally
- **Explicit instructions**: Repo-owned agent behavior (no hidden system prompts)
- **Composable**: VS Code UI, agent logic, and LLM runtime are separable
- **Swappable backend**: Ollama → vLLM → cloud GPU without redesign
- **Incremental**: Start assistant-style, evolve toward true agent

---

## Target Capabilities (Phased)

### Phase 1 – Assistant (MVP)

- VS Code chat panel
- Repo-aware responses
- Custom system + repo instructions
- Code generation & explanation
- Local LLM via Ollama

### Phase 2 – Editor Integration

- Apply edits to files
- Diff-based suggestions
- Selection-aware prompting

### Phase 3 – Agent Behavior

- Tool calling (git, shell, filesystem)
- Multi-step reasoning
- Guarded execution (user approval)

---

## Architecture Overview

```text
VS Code Extension (UI + commands)
        ↓
Agent Orchestrator (prompting, context, tools)
        ↓
LLM Runtime (Ollama → vLLM → Cloud GPU)
```

---

## Repo Layout (Proposed)

```text
local-vscode-agent/
│
├─ docs/
│   ├─ gameplan.md          # High-level roadmap
│   ├─ architecture.md      # System design details
│   ├─ prompting.md         # Prompt & context strategy
│   └─ models.md            # Model evaluations & notes
│
├─ agent/
│   ├─ system.md            # Core agent behavior
│   ├─ coding.md            # Coding conventions
│   ├─ security.md          # Guardrails & safety
│   └─ tools.md             # Tool usage rules
│
├─ vscode-extension/
│   ├─ package.json
│   ├─ src/
│   │   ├─ extension.ts
│   │   ├─ agentClient.ts
│   │   └─ contextBuilder.ts
│   └─ README.md
│
├─ runtime/
│   ├─ ollama/
│   │   └─ config.md
│   └─ future/
│       └─ vllm.md
│
└─ README.md
```

---

## LLM Runtime – Initial Choice

### Ollama (Phase 1)

- Simple local HTTP API
- Easy model switching
- Good VS Code ergonomics

**Initial model candidates:**

- DeepSeek-Coder 6.7B / 7B
- Qwen2.5-Coder 7B
- Code Llama 7B

---

## Prompting Strategy

### Role Separation

- **System**: Agent identity + constraints
- **Developer**: Repo-specific rules
- **User**: Task request
- **Context**: Files, selection, repo summary

### Instruction Loading

- Load all files in `/agent/`
- Concatenate into system/developer prompt
- Append dynamic context per request

---

## VS Code Strategy

### Phase 1

- Chat panel only
- Manual commands (Ask Agent)
- No inline autocomplete yet

### Phase 2+

- Diff-based edits
- Selection-aware commands
- Optional inline suggestions

---

## Proof of Concept Using an Existing Extension

To validate objectives quickly (offload long jobs to local LLM + reduce babysitting), start with an existing VS Code extension as the “front-end” while the custom extension matures.

### Recommended: Continue.dev (POC)

- Use Continue.dev as the chat/edit UI and basic orchestration.
- Point Continue.dev at a local Ollama model for the primary work.
- Store repo-level behavior rules in `/agent/*.md` and reference them from Continue “rules”.

**POC deliverable:** one repeatable job (e.g., “Docs Pack”) that produces tangible repo artifacts under `/docs` with minimal manual steering.

### Why this helps

- Fast validation of the local-LLM workflow and ergonomics.
- Lets us compare quality/latency across models before building deeper automation.
- Keeps the custom extension focused on durable primitives (prompt envelope, controls, tool gating).

---

## Tooling (Deferred)

Planned tools:

- `read_file`
- `write_file`
- `git_diff`
- `run_shell`

All tool execution gated by user approval.

---

## Migration Path

- Ollama → vLLM on GPU VM
- Same prompt format
- Same VS Code extension
- Swap endpoint only

---

## Success Criteria

- Feels comparable to Copilot Chat
- Fully repo-owned behavior
- Deterministic, inspectable prompts
- Easy to extend toward true agent

---

## Next Steps

1. Create GitHub repo
2. Commit this document
3. Configure Continue.dev to use Ollama for a POC job (local-first)
4. Flesh out `/agent/*.md` (system + developer rules)
5. Run a POC “job” and capture results/lessons learned in `/docs`
6. Select VS Code extension approach (reuse vs custom deeper build)
7. Wire/extend the custom extension for “job mode” (guarded writes, later tools)
