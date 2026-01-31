# vLLM Migration Path

## Overview

vLLM is a high-performance LLM serving library that can replace Ollama for higher throughput and lower latency.

## When to Migrate

- If MVP shows high demand for concurrent requests
- When deployed on GPU infrastructure
- For production-grade serving requirements
- When quantization or advanced optimization is needed

## Architecture Changes

Minimal changes required:

```
Before: Extension → Ollama HTTP → Local Model
After:  Extension → vLLM HTTP → Local/Remote GPU
```

The agentClient.ts interface remains the same; only the endpoint URL changes.

## vLLM Endpoint

Instead of Ollama's `/api/generate`, vLLM uses OpenAI-compatible `/v1/completions`:

```bash
# Start vLLM server
vllm serve <model> --port 8000
```

The extension can be configured to use `http://localhost:8000` as the baseUrl.

## Configuration

```json
{
  "localAgent.ollama.baseUrl": "http://localhost:8000",
  "localAgent.ollama.model": "deepseek-coder",
  "localAgent.runtime": "vllm"
}
```

## Adapter Pattern

Create a `vllmClient.ts` adapter that implements the same interface as `agentClient.ts` for seamless swapping.

## Future Considerations

- Load balancing across multiple vLLM instances
- Model quantization (GPTQ, AWQ)
- Batch processing for efficiency
- Metrics and monitoring
