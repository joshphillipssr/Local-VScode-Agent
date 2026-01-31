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

let outputChannel: vscode.OutputChannel;
let agentClient: AgentClient;
let contextBuilder: ContextBuilder;
let chatPanel: vscode.WebviewPanel | undefined;

export async function activate(context: vscode.ExtensionContext) {
  // Create output channel for logging
  outputChannel = vscode.window.createOutputChannel('Local Agent');
  outputChannel.appendLine('Local Agent extension activated');

  // Initialize agent components
  agentClient = createAgentClient();
  contextBuilder = new ContextBuilder();

  // Register commands
  const askDisposable = vscode.commands.registerCommand('localAgent.ask', handleAskCommand);
  context.subscriptions.push(askDisposable);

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
  panel.webview.html = getWebviewContent();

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
  if (message.command === 'sendMessage') {
    const userRequest = message.text;
    outputChannel.appendLine(`User: ${userRequest}`);

    try {
      // Build context
      const context = await contextBuilder.buildContext(userRequest);

      // Load agent instructions
      const agentInstructions = await loadAgentInstructions();

      // Format prompt
      const prompt = contextBuilder.formatPrompt(context, agentInstructions);
      outputChannel.appendLine(`Prompt length: ${prompt.length} chars`);

      // Show loading state
      panel.webview.postMessage({
        command: 'setLoading',
        loading: true,
      });

      // Send to Ollama
      const response = await agentClient.ask(prompt);
      outputChannel.appendLine(`Response: ${response.substring(0, 200)}...`);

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
 * Load agent instructions from /agent directory.
 */
async function loadAgentInstructions(): Promise<string> {
  const workspaceFolders = vscode.workspace.workspaceFolders;
  if (!workspaceFolders) {
    return '';
  }

  const agentDir = path.join(workspaceFolders[0].uri.fsPath, 'agent');
  if (!fs.existsSync(agentDir)) {
    return '';
  }

  let instructions = '';
  const files = ['system.md', 'coding.md', 'security.md', 'tools.md'];

  for (const file of files) {
    const filePath = path.join(agentDir, file);
    if (fs.existsSync(filePath)) {
      const content = fs.readFileSync(filePath, 'utf-8');
      instructions += content + '\n\n';
    }
  }

  return instructions.trim();
}

/**
 * Generate the HTML content for the chat webview.
 */
function getWebviewContent(): string {
  return `
    <!DOCTYPE html>
    <html lang="en">
    <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>Local Agent Chat</title>
      <style>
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

      <script>
        const vscode = acquireVsCodeApi();
        const chatContainer = document.getElementById('chat-container');
        const messageInput = document.getElementById('message-input');
        const sendButton = document.getElementById('send-button');
        let isLoading = false;

        function addMessageToUI(role, content) {
          const messageEl = document.createElement('div');
          messageEl.className = \`message \${role}\`;
          
          // Simple markdown-like formatting
          let formattedContent = content
            .replace(/\`\`\`([^\\n]*)\n(.*?)\`\`\`/gs, (match, lang, code) => {
              return \`<pre style="background-color: var(--vscode-editor-background); padding: 8px; border-radius: 4px; overflow-x: auto;"><code>\${escapeHtml(code)}</code></pre>\`;
            })
            .replace(/\`([^\`]+)\`/g, '<code>$1</code>')
            .replace(/\\n/g, '<br>');
          
          messageEl.innerHTML = formattedContent;
          chatContainer.appendChild(messageEl);
          chatContainer.scrollTop = chatContainer.scrollHeight;
        }

        function escapeHtml(text) {
          const div = document.createElement('div');
          div.textContent = text;
          return div.innerHTML;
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
