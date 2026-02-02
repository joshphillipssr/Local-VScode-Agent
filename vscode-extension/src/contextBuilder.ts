/**
 * Context Builder
 * 
 * Extracts and formats context from the VS Code editor:
 * - Selected text
 * - Active file path
 * - Bounded file content preview
 */

import * as vscode from 'vscode';
import * as path from 'path';

export interface Context {
  selectedText?: string;
  activeFilePath?: string;
  activeFileContent?: string;
  userRequest: string;
}

export class ContextBuilder {
  private maxContentBytes = 2048;

  /**
   * Build context from the current editor state and user request.
   */
  async buildContext(userRequest: string): Promise<Context> {
    const selectedText = this.getSelectedText();
    const activeFilePath = this.getActiveFilePath();
    const activeFileContent = await this.getActiveFileContent();

    return {
      selectedText,
      activeFilePath,
      activeFileContent,
      userRequest,
    };
  }

  /**
   * Format context into a structured prompt envelope.
   */
  formatPrompt(
    context: Context,
    instructions: { system: string; developer: string }
  ): { system: string; user: string } {
    const system = `[SYSTEM]\n${instructions.system}\n\n[DEVELOPER]\n${instructions.developer}`.trim();

    let user = '[CONTEXT]\n';

    if (context.selectedText) {
      user += '[SELECTED TEXT]\n';
      user += context.selectedText;
      user += '\n\n';
    }

    if (context.activeFilePath) {
      user += '[ACTIVE FILE]\n';
      user += context.activeFilePath;
      user += '\n\n';
    }

    if (context.activeFileContent) {
      user += '[FILE CONTENT PREVIEW]\n';
      user += context.activeFileContent;
      user += '\n\n';
    }

    user += '[USER]\n';
    user += context.userRequest;

    return { system, user };
  }

  /**
   * Get the currently selected text in the active editor.
   */
  private getSelectedText(): string | undefined {
    const editor = vscode.window.activeTextEditor;
    if (!editor) {
      return undefined;
    }

    const selection = editor.selection;
    if (selection.isEmpty) {
      return undefined;
    }

    return editor.document.getText(selection);
  }

  /**
   * Get the file path of the active editor.
   */
  private getActiveFilePath(): string | undefined {
    const editor = vscode.window.activeTextEditor;
    if (!editor) {
      return undefined;
    }

    const workspaceFolder = vscode.workspace.getWorkspaceFolder(editor.document.uri);
    if (!workspaceFolder) {
      return editor.document.fileName;
    }

    // Return relative path
    return path.relative(workspaceFolder.uri.fsPath, editor.document.fileName);
  }

  /**
   * Get a bounded preview of the active file content.
   */
  private async getActiveFileContent(): Promise<string | undefined> {
    const editor = vscode.window.activeTextEditor;
    if (!editor) {
      return undefined;
    }

    const content = editor.document.getText();

    // Truncate to max bytes
    if (Buffer.byteLength(content, 'utf8') > this.maxContentBytes) {
      // Take first N bytes (approximately)
      const lines = content.split('\n');
      let result = '';
      let byteCount = 0;

      for (const line of lines) {
        const lineBytes = Buffer.byteLength(line + '\n', 'utf8');
        if (byteCount + lineBytes > this.maxContentBytes) {
          result += '\n…(truncated)';
          break;
        }
        result += line + '\n';
        byteCount += lineBytes;
      }

      return result;
    }

    return content;
  }
}
