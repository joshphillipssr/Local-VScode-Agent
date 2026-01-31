# Ollama Configuration

## Setup

Ollama is the default LLM runtime for Phase 1. It provides a simple HTTP API for model inference.

## Installation

1. Download Ollama from https://ollama.ai
2. Install and start the Ollama server:
   ```bash
   ollama serve
   ```
   Default: Listens on `http://localhost:11434`

## Model Pulling

Pull a model before using the extension:

```bash
# Recommended for Phase 1
ollama pull deepseek-coder

# Or alternative models
ollama pull qwen2.5-coder
ollama pull codellama
```

## Configuration in VS Code

Set these in your workspace settings:

```json
{
  "localAgent.ollama.baseUrl": "http://localhost:11434",
  "localAgent.ollama.model": "deepseek-coder"
}
```

## API Details

The extension uses Ollama's `/api/generate` endpoint:

```
POST http://localhost:11434/api/generate
Content-Type: application/json

{
  "model": "deepseek-coder",
  "prompt": "...",
  "stream": false,
  "options": {
    "num_predict": 1024,
    "temperature": 0.7
  }
}
```

Response:
```json
{
  "model": "deepseek-coder",
  "created_at": "2025-01-31T...",
  "response": "...",
  "done": true,
  "total_duration": 1234567890,
  "load_duration": 234567890,
  "prompt_eval_count": 10,
  "prompt_eval_duration": 456789000,
  "eval_count": 256,
  "eval_duration": 543210000
}
```

## Troubleshooting

- **Connection Error**: Ensure Ollama is running (`ollama serve`)
- **Model Not Found**: Pull the model first (`ollama pull <model>`)
- **Timeout**: Increase timeout in extension settings if model is slow
- **Memory Issues**: Reduce model size or close other applications
