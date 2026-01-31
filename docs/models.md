# Model Evaluation & Selection

## Phase 1 Recommended Models

### DeepSeek-Coder 6.7B
- **Strengths**: Excellent code understanding, fast inference, good balance of size/capability
- **Recommended for MVP**: YES
- **Notes**: Strong on code generation and explanation

### Qwen2.5-Coder 7B
- **Strengths**: Multilingual, good instruction following, recent release
- **Recommended for MVP**: YES
- **Notes**: Slightly larger but handles complex prompts well

### Code Llama 7B
- **Strengths**: Well-known, good community support, stable
- **Recommended for MVP**: OPTIONAL
- **Notes**: Older but reliable baseline

## Model Configuration

Models are configured via VS Code settings:

```json
{
  "localAgent.ollama.baseUrl": "http://localhost:11434",
  "localAgent.ollama.model": "deepseek-coder"
}
```

## Performance Guidelines

- **Latency Target**: < 5 seconds per request (for MVP)
- **Memory**: Prefer models under 8GB VRAM
- **Quality**: Prioritize code understanding over general knowledge

## Future Considerations

- Evaluation on internal code quality metrics
- A/B testing different models
- Larger models for specialized tasks
- Quantization for faster inference
- Remote GPU support via vLLM

## Ollama Installation

```bash
# Install Ollama from https://ollama.ai
ollama pull deepseek-coder  # or other model
ollama serve  # Start the Ollama server
```

The extension expects Ollama to be running on the configured baseUrl.
