/**
 * POC Job Runner
 * 
 * Executes a single job that instructs the LLM to generate a documentation pack.
 * Collects repo context, calls Ollama, parses JSON output, and writes files to disk.
 */

import * as vscode from 'vscode';
import * as fs from 'fs';
import * as path from 'path';

export interface JobFile {
  path: string;
  content: string;
}

export interface JobOutput {
  summary: string;
  files: JobFile[];
}

export class JobRunner {
  private maxContextBytes = 30720; // 30KB

  /**
   * Collect minimal repo context for the job.
   * Returns bounded context and metadata about truncations.
   */
  async collectJobContext(workspaceFolder: vscode.WorkspaceFolder): Promise<{
    context: string;
    truncated: boolean;
  }> {
    let context = '';
    let byteCount = 0;

    const files = [
      'docs/gameplan.md',
      'docs/architecture.md',
      'docs/prompting.md',
      'README.md',
      'agent/system.md',
      'agent/coding.md',
      'agent/security.md',
      'agent/tools.md',
    ];

    for (const file of files) {
      const filePath = path.join(workspaceFolder.uri.fsPath, file);
      if (!fs.existsSync(filePath)) {
        continue;
      }

      try {
        const content = fs.readFileSync(filePath, 'utf-8');
        const header = `\n=== ${file} ===\n`;
        const headerBytes = Buffer.byteLength(header, 'utf8');
        const contentBytes = Buffer.byteLength(content, 'utf8');

        if (byteCount + headerBytes + contentBytes > this.maxContextBytes) {
          context += `\n\n…(context truncated at ${byteCount} bytes, max ${this.maxContextBytes})`;
          return { context, truncated: true };
        }

        context += header + content;
        byteCount += headerBytes + contentBytes;
      } catch (error) {
        // Silently skip unreadable files
      }
    }

    return { context, truncated: false };
  }

  /**
   * Create the job spec (user message) for the LLM.
   */
  createJobSpec(repoContext: string): string {
    return `You are a documentation automation agent. Your task is to analyze the provided repository context and generate a complete documentation pack.

IMPORTANT CONSTRAINTS:
1. Output ONLY valid JSON, no markdown, no explanation, no extra text
2. All file paths MUST be under docs/ directory
3. Each file MUST have non-empty content
4. Do not omit any files from the "files" array

REQUIRED OUTPUT FORMAT:
{
  "summary": "Brief summary of what was generated and any key decisions",
  "files": [
    {
      "path": "docs/filename.md",
      "content": "Complete file content here"
    }
  ]
}

REPOSITORY CONTEXT:
${repoContext}

TASK:
Generate a POC documentation pack that:
1. Always includes docs/poc-report.md with an analysis of the current codebase and POC status
2. Updates docs/architecture.md if it needs improvements based on current code
3. Updates docs/prompting.md if needed with latest envelope structure
4. May include other docs/ files as needed

Begin output with { immediately.`;
  }

  /**
   * Validate a parsed job output.
   */
  validateJobOutput(output: any): { valid: boolean; error?: string } {
    if (!output || typeof output !== 'object') {
      return { valid: false, error: 'Response is not an object' };
    }

    if (typeof output.summary !== 'string') {
      return { valid: false, error: 'Missing or invalid summary field' };
    }

    if (!Array.isArray(output.files)) {
      return { valid: false, error: 'Missing or invalid files array' };
    }

    for (const file of output.files) {
      if (typeof file.path !== 'string' || typeof file.content !== 'string') {
        return { valid: false, error: 'File has missing path or content' };
      }

      if (!file.path.startsWith('docs/')) {
        return { valid: false, error: `File path outside docs/: ${file.path}` };
      }

      if (file.content.trim().length === 0) {
        return { valid: false, error: `Empty content for file: ${file.path}` };
      }
    }

    return { valid: true };
  }

  /**
   * Prompt user for confirmation before writing files.
   */
  async confirmFileWrite(filesToWrite: JobFile[]): Promise<boolean> {
    const fileList = filesToWrite.map((f) => `  - ${f.path}`).join('\n');
    const message = `About to write ${filesToWrite.length} file(s):\n${fileList}\n\nContinue?`;

    const result = await vscode.window.showInformationMessage(message, 'Write Files', 'Cancel');
    return result === 'Write Files';
  }

  /**
   * Write files to disk in the workspace.
   */
  async writeFiles(workspaceFolder: vscode.WorkspaceFolder, files: JobFile[]): Promise<string[]> {
    const written: string[] = [];

    for (const file of files) {
      const filePath = path.join(workspaceFolder.uri.fsPath, file.path);
      const dir = path.dirname(filePath);

      // Create directories if needed
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }

      fs.writeFileSync(filePath, file.content, 'utf-8');
      written.push(file.path);
    }

    return written;
  }
}
