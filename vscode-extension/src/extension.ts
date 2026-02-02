/**
 * Local VS Code Agent Extension
 * 
 * Main extension entry point. Registers commands and manages the chat webview panel.
 */

import * as vscode from 'vscode';
import * as fs from 'fs';
import * as path from 'path';
import { AgentClient } from './agentClient';
import { ContextBuilder } from './contextBuilder';
import { JobRunner } from './jobRunner';

let outputChannel: vscode.OutputChannel;
let agentClient: AgentClient;
let contextBuilder: ContextBuilder;
let jobRunner: JobRunner;
let chatPanel: vscode.WebviewPanel | undefined;

export async function activate(context: vscode.ExtensionContext) {
  // Create output channel for logging
  outputChannel = vscode.window.createOutputChannel('Local Agent');
  outputChannel.appendLine('Local Agent extension activated');

  // Initialize agent components
  agentClient = createAgentClient();
  contextBuilder = new ContextBuilder();
  jobRunner = new JobRunner();

  // Register commands
  const askDisposable = vscode.commands.registerCommand('localAgent.ask', handleAskCommand);
  context.subscriptions.push(askDisposable);

  const jobDisposable = vscode.commands.registerCommand('localAgent.runPocDocsJob', handleRunPocJobCommand);
  context.subscriptions.push(jobDisposable);

  // Listen for configuration changes
  context.subscriptions.push(
    vscode.workspace.onDidChangeConfiguration((e) => {
      if (e.affectsConfiguration('localAgent')) {
        agentClient = createAgentClient();
        outputChannel.appendLine('Configuration updated');
      }
    })
  );

  outputChannel.appendLine('Ready to chat. Run "Local Agent: Ask" to start.');
  outputChannel.appendLine('POC Job available: "Local Agent: Run POC Job (Docs Pack)"');
}

export function deactivate() {
  outputChannel.dispose();
}

/**
 * Create or update the AgentClient with current settings.
 */
function createAgentClient(): AgentClient {
  const config = vscode.workspace.getConfiguration('localAgent.ollama');
  const baseUrl = config.get<string>('baseUrl') || 'http://localhost:11434';
  const model = config.get<string>('model') || 'deepseek-coder';
  const timeout = vscode.workspace.getConfiguration('localAgent.agent').get<number>('timeout') || 60000;

  return new AgentClient({ baseUrl, model, timeout });
}

/**
 * Handle the "Local Agent: Ask" command.
 */
async function handleAskCommand() {
  try {
    // Get or create chat panel
    if (!chatPanel) {
      chatPanel = createChatPanel();
    } else {
      chatPanel.reveal(vscode.ViewColumn.Beside);
    }
  } catch (error) {
    outputChannel.appendLine(`Error opening chat panel: ${error}`);
    vscode.window.showErrorMessage('Failed to open chat panel');
  }
}

/**
 * Create a new webview panel for chat.
 */
function createChatPanel(): vscode.WebviewPanel {
  const panel = vscode.window.createWebviewPanel(
    'localAgentChat',
    'Local Agent Chat',
    vscode.ViewColumn.Beside,
    {
      enableScripts: true,
      retainContextWhenHidden: true,
    }
  );

  // Set webview HTML
  panel.webview.html = getWebviewContent(panel.webview);

  // Handle messages from webview
  panel.webview.onDidReceiveMessage(
    (message) => handleWebviewMessage(message, panel),
    undefined
  );

  // Clean up when panel is closed
  panel.onDidDispose(
    () => {
      chatPanel = undefined;
    },
    undefined
  );

  return panel;
}

/**
 * Handle messages from the webview (chat input).
 */
async function handleWebviewMessage(message: any, panel: vscode.WebviewPanel) {
  if (!message || typeof message !== 'object' || typeof message.command !== 'string') {
    return;
  }

  if (message.command === 'sendMessage') {
    if (typeof message.text !== 'string') {
      return;
    }

    const userRequest = message.text;
    outputChannel.appendLine(`User request length: ${userRequest.length} chars`);

    try {
      // Build context
      const context = await contextBuilder.buildContext(userRequest);

      // Load agent instructions
      const agentInstructions = await loadAgentInstructions();

      // Format prompt
      const formatted = contextBuilder.formatPrompt(context, agentInstructions);
      outputChannel.appendLine(
        `Prompt lengths - system: ${formatted.system.length} chars, user: ${formatted.user.length} chars`
      );
      outputChannel.appendLine(
        `Context metadata - selected: ${context.selectedText?.length ?? 0} chars, active file: ${context.activeFilePath ?? 'none'}, preview: ${context.activeFileContent?.length ?? 0} chars`
      );

      // Show loading state
      panel.webview.postMessage({
        command: 'setLoading',
        loading: true,
      });

      // Send to Ollama
      const response = await agentClient.askChat([
        { role: 'system', content: formatted.system },
        { role: 'user', content: formatted.user },
      ]);
      outputChannel.appendLine(`Response length: ${response.length} chars`);

      // Send response back to webview
      panel.webview.postMessage({
        command: 'addMessage',
        role: 'assistant',
        content: response,
      });
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : String(error);
      outputChannel.appendLine(`Error: ${errorMessage}`);

      panel.webview.postMessage({
        command: 'addMessage',
        role: 'error',
        content: `Error: ${errorMessage}`,
      });
    } finally {
      panel.webview.postMessage({
        command: 'setLoading',
        loading: false,
      });
    }
  }
}

/**
 * Handle the "Local Agent: Run POC Job (Docs Pack)" command.
 */
async function handleRunPocJobCommand() {
  const workspaceFolders = vscode.workspace.workspaceFolders;
  if (!workspaceFolders || workspaceFolders.length === 0) {
    vscode.window.showErrorMessage('No workspace folder open');
    return;
  }

  const workspaceFolder = workspaceFolders[0];
  outputChannel.appendLine('POC Job: Starting documentation pack generation');

  try {
    // Collect context
    outputChannel.appendLine('POC Job: Collecting repository context...');
    const { context: repoContext, truncated } = await jobRunner.collectJobContext(workspaceFolder);
    outputChannel.appendLine(
      `POC Job: Context collected (${Buffer.byteLength(repoContext, 'utf8')} bytes, truncated: ${truncated})`
    );

    // Load agent instructions
    const agentInstructions = await loadAgentInstructions();
    const systemPrompt = `[SYSTEM]\n${agentInstructions.system}\n\n[DEVELOPER]\n${agentInstructions.developer}`.trim();

    // Create job spec
    const userPrompt = jobRunner.createJobSpec(repoContext);
    outputChannel.appendLine(`POC Job: Job spec created (${userPrompt.length} chars)`);

    // Show progress
    await vscode.window.withProgress(
      {
        location: vscode.ProgressLocation.Notification,
        title: 'Running POC documentation job...',
        cancellable: false,
      },
      async (progress) => {
        progress.report({ increment: 0 });

        // Call Ollama
        outputChannel.appendLine('POC Job: Calling Ollama /api/chat...');
        const response = await agentClient.askChat([
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt },
        ]);
        outputChannel.appendLine(`POC Job: Response received (${response.length} chars)`);
        progress.report({ increment: 50 });

        // Parse JSON
        outputChannel.appendLine('POC Job: Parsing JSON response...');
        let jobOutput: any;
        try {
          jobOutput = JSON.parse(response);
        } catch (parseError) {
          throw new Error(`Failed to parse LLM response as JSON: ${parseError}`);
        }

        // Validate
        const validation = jobRunner.validateJobOutput(jobOutput);
        if (!validation.valid) {
          throw new Error(`Job output validation failed: ${validation.error}`);
        }
        outputChannel.appendLine(`POC Job: Validation passed. Summary: ${jobOutput.summary}`);
        progress.report({ increment: 25 });

        // Confirm and write
        const filesToWrite = jobOutput.files as any[];
        const confirmed = await jobRunner.confirmFileWrite(filesToWrite);
        if (!confirmed) {
          outputChannel.appendLine('POC Job: Cancelled by user');
          vscode.window.showInformationMessage('POC job cancelled');
          return;
        }

        const written = await jobRunner.writeFiles(workspaceFolder, filesToWrite);
        outputChannel.appendLine(`POC Job: Wrote ${written.length} files: ${written.join(', ')}`);
        progress.report({ increment: 25 });

        // Show summary
        vscode.window.showInformationMessage(`POC job complete! Generated ${written.length} files.\n\n${jobOutput.summary}`);
      }
    );
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    outputChannel.appendLine(`POC Job Error: ${errorMessage}`);
    vscode.window.showErrorMessage(`POC job failed: ${errorMessage}`);
  }
}

/**
 * Load agent instructions from /agent directory.
 */
async function loadAgentInstructions(): Promise<{ system: string; developer: string }> {
  const workspaceFolders = vscode.workspace.workspaceFolders;
  if (!workspaceFolders || workspaceFolders.length === 0) {
    return { system: '', developer: '' };
  }

  const agentDir = getAgentDirectory(workspaceFolders);
  if (!agentDir || !fs.existsSync(agentDir)) {
    return { system: '', developer: '' };
  }

  const systemFile = path.join(agentDir, 'system.md');
  const system = fs.existsSync(systemFile) ? fs.readFileSync(systemFile, 'utf-8').trim() : '';

  const developerParts: string[] = [];
  const developerFiles = ['coding.md', 'security.md', 'tools.md'];
  for (const file of developerFiles) {
    const filePath = path.join(agentDir, file);
    if (fs.existsSync(filePath)) {
      const content = fs.readFileSync(filePath, 'utf-8').trim();
      if (content.length > 0) {
        developerParts.push(content);
      }
    }
  }

  return { system, developer: developerParts.join('\n\n') };
}

function getAgentDirectory(workspaceFolders: readonly vscode.WorkspaceFolder[]): string | undefined {
  const activeEditor = vscode.window.activeTextEditor;
  const activeUri = activeEditor?.document.uri;

  if (activeUri) {
    const owningFolder = vscode.workspace.getWorkspaceFolder(activeUri);
    if (owningFolder) {
      return path.join(owningFolder.uri.fsPath, 'agent');
    }
  }

  return path.join(workspaceFolders[0].uri.fsPath, 'agent');
}

/**
 * Generate the HTML content for the chat webview.
 */
function getWebviewContent(webview: vscode.Webview): string {
  const nonce = getNonce();
  const csp = `default-src 'none'; img-src ${webview.cspSource} data:; style-src 'nonce-${nonce}'; script-src 'nonce-${nonce}';`;

  return `
    <!DOCTYPE html>
    <html lang="en">
    <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>Local Agent Chat</title>
      <meta http-equiv="Content-Security-Policy" content="${csp}">
      <style nonce="${nonce}">
        * {
          margin: 0;
          padding: 0;
          box-sizing: border-box;
        }

        body {
          font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
          display: flex;
          flex-direction: column;
          height: 100vh;
          background-color: var(--vscode-editor-background);
          color: var(--vscode-editor-foreground);
        }

        #chat-container {
          flex: 1;
          overflow-y: auto;
          padding: 16px;
          display: flex;
          flex-direction: column;
          gap: 12px;
        }

        .message {
          padding: 12px 16px;
          border-radius: 8px;
          word-wrap: break-word;
          white-space: pre-wrap;
          max-width: 90%;
        }

        .message.user {
          background-color: var(--vscode-inputOption-activeBorder);
          color: var(--vscode-editor-foreground);
          align-self: flex-end;
          margin-right: 8px;
        }

        .message.assistant {
          background-color: var(--vscode-commandCenter-border);
          color: var(--vscode-editor-foreground);
          align-self: flex-start;
          margin-left: 8px;
        }

        .message.error {
          background-color: var(--vscode-errorForeground);
          color: var(--vscode-editor-background);
          align-self: flex-start;
          margin-left: 8px;
        }

        .message code {
          background-color: var(--vscode-editor-background);
          padding: 2px 6px;
          border-radius: 3px;
          font-family: 'Monaco', 'Menlo', 'Ubuntu Mono', 'Consolas', monospace;
          font-size: 0.9em;
        }

        .message pre {
          background-color: var(--vscode-editor-background);
          padding: 8px;
          border-radius: 4px;
          overflow-x: auto;
          margin: 8px 0;
        }

        .loading {
          text-align: center;
          color: var(--vscode-descriptionForeground);
          padding: 16px;
        }

        .loading::after {
          content: '';
          animation: dots 1.5s steps(4, end) infinite;
        }

        @keyframes dots {
          0%, 20% { content: ''; }
          40% { content: '.'; }
          60% { content: '..'; }
          80%, 100% { content: '...'; }
        }

        #input-container {
          display: flex;
          gap: 8px;
          padding: 16px;
          border-top: 1px solid var(--vscode-widget-border);
        }

        #message-input {
          flex: 1;
          padding: 10px 12px;
          border: 1px solid var(--vscode-inputBox-border);
          background-color: var(--vscode-input-background);
          color: var(--vscode-input-foreground);
          border-radius: 4px;
          font-family: inherit;
          font-size: 14px;
        }

        #message-input:focus {
          outline: none;
          border-color: var(--vscode-focusBorder);
        }

        #send-button {
          padding: 10px 16px;
          background-color: var(--vscode-button-background);
          color: var(--vscode-button-foreground);
          border: none;
          border-radius: 4px;
          cursor: pointer;
          font-weight: 500;
        }

        #send-button:hover {
          background-color: var(--vscode-button-hoverBackground);
        }

        #send-button:disabled {
          opacity: 0.5;
          cursor: not-allowed;
        }
      </style>
    </head>
    <body>
      <div id="chat-container"></div>
      <div id="input-container">
        <input
          type="text"
          id="message-input"
          placeholder="Ask the agent something..."
          autocomplete="off"
        >
        <button id="send-button">Send</button>
      </div>

      <script nonce="${nonce}">
        const vscode = acquireVsCodeApi();
        const chatContainer = document.getElementById('chat-container');
        const messageInput = document.getElementById('message-input');
        const sendButton = document.getElementById('send-button');
        let isLoading = false;

        function addMessageToUI(role, content) {
          const messageEl = document.createElement('div');
          messageEl.className = \`message \${role}\`;

          renderMessageContent(content, messageEl);
          chatContainer.appendChild(messageEl);
          chatContainer.scrollTop = chatContainer.scrollHeight;
        }

        function renderMessageContent(content, container) {
          const codeBlockPattern = /\`\`\`([^\\n]*)\n([\\s\\S]*?)\`\`\`/g;
          let lastIndex = 0;
          let match;

          while ((match = codeBlockPattern.exec(content)) !== null) {
            const textBefore = content.slice(lastIndex, match.index);
            appendTextWithInlineCode(textBefore, container);

            const codeText = match[2];
            const pre = document.createElement('pre');
            const code = document.createElement('code');
            code.textContent = codeText;
            pre.appendChild(code);
            container.appendChild(pre);

            lastIndex = match.index + match[0].length;
          }

          const remainingText = content.slice(lastIndex);
          appendTextWithInlineCode(remainingText, container);
        }

        function appendTextWithInlineCode(text, container) {
          const inlineCodePattern = /\`([^\`]+)\`/g;
          let lastIndex = 0;
          let match;

          while ((match = inlineCodePattern.exec(text)) !== null) {
            const textBefore = text.slice(lastIndex, match.index);
            appendTextWithLineBreaks(textBefore, container);

            const code = document.createElement('code');
            code.textContent = match[1];
            container.appendChild(code);

            lastIndex = match.index + match[0].length;
          }

          const remainingText = text.slice(lastIndex);
          appendTextWithLineBreaks(remainingText, container);
        }

        function appendTextWithLineBreaks(text, container) {
          const lines = text.split('\\n');
          lines.forEach((line, index) => {
            if (line.length > 0) {
              container.appendChild(document.createTextNode(line));
            }
            if (index < lines.length - 1) {
              container.appendChild(document.createElement('br'));
            }
          });
        }

        function setLoading(loading) {
          isLoading = loading;
          sendButton.disabled = loading;
          
          if (loading) {
            const loadingEl = document.createElement('div');
            loadingEl.id = 'loading-indicator';
            loadingEl.className = 'loading';
            chatContainer.appendChild(loadingEl);
            chatContainer.scrollTop = chatContainer.scrollHeight;
          } else {
            const loadingEl = document.getElementById('loading-indicator');
            if (loadingEl) {
              loadingEl.remove();
            }
          }
        }

        function sendMessage() {
          const text = messageInput.value.trim();
          if (!text || isLoading) {
            return;
          }

          // Add user message to UI
          addMessageToUI('user', text);
          messageInput.value = '';

          // Send to extension
          vscode.postMessage({
            command: 'sendMessage',
            text: text,
          });
        }

        sendButton.addEventListener('click', sendMessage);
        messageInput.addEventListener('keypress', (e) => {
          if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            sendMessage();
          }
        });

        // Handle messages from extension
        window.addEventListener('message', (event) => {
          const message = event.data;

          switch (message.command) {
            case 'addMessage':
              addMessageToUI(message.role, message.content);
              break;
            case 'setLoading':
              setLoading(message.loading);
              break;
          }
        });

        // Initial greeting
        addMessageToUI('assistant', 'Hello! I\\'m your Local Agent. Ask me anything about your code, or select text and ask for help.');
      </script>
    </body>
    </html>
  `;
}

function getNonce(): string {
  let text = '';
  const possible = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  for (let i = 0; i < 32; i += 1) {
    text += possible.charAt(Math.floor(Math.random() * possible.length));
  }
  return text;
}
