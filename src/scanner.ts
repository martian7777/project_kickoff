import * as vscode from 'vscode';

/** A single discovered TODO comment. */
export interface TodoItem {
  /** Workspace-relative file path the TODO was found in. */
  file: string;
  /** 1-based line number of the TODO. */
  line: number;
  /** The TODO text after the marker — becomes the issue title. */
  text: string;
}

/**
 * Matches a line whose first non-whitespace content is a `//` or `#` line
 * comment introducing a `TODO:` marker. Captures the trailing text.
 *
 * Examples that match:
 *   // TODO: wire up retries
 *   #   TODO:   document this
 */
const TODO_PATTERN = /^\s*(?:\/\/|#)\s*TODO:\s*(.+?)\s*$/;

/**
 * Scan every file in the workspace (excluding `node_modules` and `.git`) for
 * `// TODO:` / `# TODO:` comments and return them as structured items.
 */
export async function scanWorkspaceForTodos(): Promise<TodoItem[]> {
  const uris = await vscode.workspace.findFiles('**/*', '**/{node_modules,.git}/**');

  const todos: TodoItem[] = [];

  for (const uri of uris) {
    let document: vscode.TextDocument;
    try {
      document = await vscode.workspace.openTextDocument(uri);
    } catch {
      // Skip binary or otherwise unreadable files.
      continue;
    }

    const relativePath = vscode.workspace.asRelativePath(uri);

    for (let lineNo = 0; lineNo < document.lineCount; lineNo++) {
      const lineText = document.lineAt(lineNo).text;
      const match = TODO_PATTERN.exec(lineText);
      if (match) {
        todos.push({
          file: relativePath,
          line: lineNo + 1,
          text: match[1].trim(),
        });
      }
    }
  }

  return todos;
}
