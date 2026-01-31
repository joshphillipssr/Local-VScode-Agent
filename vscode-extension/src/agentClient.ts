/**
 * Ollama HTTP Client
 * 
 * Handles communication with the Ollama LLM endpoint.
 * Implements request formatting, response parsing, and error handling.
 */

export interface OllamaRequest {
  model: string;
  prompt: string;
  stream?: boolean;
  options?: {
    num_predict?: number;
    temperature?: number;
    top_p?: number;
    top_k?: number;
  };
}

export interface OllamaResponse {
  model: string;
  created_at: string;
  response: string;
  done: boolean;
  total_duration?: number;
  load_duration?: number;
  prompt_eval_count?: number;
  prompt_eval_duration?: number;
  eval_count?: number;
  eval_duration?: number;
}

export interface AgentClientConfig {
  baseUrl: string;
  model: string;
  timeout?: number;
}

export class AgentClient {
  private config: AgentClientConfig;

  constructor(config: AgentClientConfig) {
    this.config = {
      timeout: 60000,
      ...config,
    };
  }

  /**
   * Send a prompt to Ollama and get a response.
   */
  async ask(prompt: string): Promise<string> {
    const request: OllamaRequest = {
      model: this.config.model,
      prompt,
      stream: false,
      options: {
        num_predict: 1024,
        temperature: 0.7,
        top_p: 0.9,
        top_k: 40,
      },
    };

    const response = await this.makeRequest(request);
    return response.response.trim();
  }

  /**
   * Make an HTTP request to the Ollama endpoint.
   * Throws an error if the request fails.
   */
  private async makeRequest(request: OllamaRequest): Promise<OllamaResponse> {
    const url = `${this.config.baseUrl}/api/generate`;
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), this.config.timeout);

    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(request),
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        throw new Error(
          `Ollama request failed with status ${response.status}: ${response.statusText}`
        );
      }

      const data = (await response.json()) as OllamaResponse;
      return data;
    } catch (error) {
      clearTimeout(timeoutId);

      if (error instanceof TypeError) {
        // Network error
        throw new Error(
          `Network error: Unable to reach Ollama at ${this.config.baseUrl}. Is Ollama running?`
        );
      }

      if ((error as Error).name === 'AbortError') {
        throw new Error(`Request timed out after ${this.config.timeout}ms`);
      }

      throw error;
    }
  }

  /**
   * Update the configuration (e.g., when settings change).
   */
  updateConfig(config: Partial<AgentClientConfig>): void {
    this.config = { ...this.config, ...config };
  }
}
