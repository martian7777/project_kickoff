import * as vscode from 'vscode';
import { graphql } from '@octokit/graphql';

import { getGitHubSession } from './auth';
import { initAndPushGit, buildAuthenticatedRemote } from './gitManager';
import { createRemoteRepo, createKanbanBoard, createIssueAndLink } from './githubSetup';
import { scanWorkspaceForTodos } from './scanner';

export function activate(context: vscode.ExtensionContext): void {
  const disposable = vscode.commands.registerCommand(
    'projectKickoff.initializeAndSync',
    () => runKickoff(),
  );
  context.subscriptions.push(disposable);
}

export function deactivate(): void {
  /* nothing to clean up */
}

/**
 * The end-to-end flow: authenticate, create the remote repo, push local code,
 * build the Kanban board, scan for TODOs and file them as issues.
 */
async function runKickoff(): Promise<void> {
  // A workspace is required before we can do anything useful.
  const workspaceFolder = vscode.workspace.workspaceFolders?.[0];
  if (!workspaceFolder) {
    vscode.window.showErrorMessage('Project Kickoff: open a folder/workspace first.');
    return;
  }
  const workspacePath = workspaceFolder.uri.fsPath;

  // Ask for the repository/project name.
  const projectName = await vscode.window.showInputBox({
    title: 'Project Kickoff',
    prompt: 'Name for the new GitHub repository',
    placeHolder: 'my-awesome-project',
    validateInput: (value) =>
      /^[A-Za-z0-9._-]+$/.test(value.trim())
        ? undefined
        : 'Use only letters, numbers, dots, hyphens and underscores.',
  });

  if (!projectName) {
    return; // User cancelled.
  }
  const repoName = projectName.trim();

  try {
    await vscode.window.withProgress(
      {
        location: vscode.ProgressLocation.Notification,
        title: 'Project Kickoff',
        cancellable: false,
      },
      async (progress) => {
        // ── Phase 1: Authenticate ──────────────────────────────────────────
        progress.report({ message: 'Authenticating...' });
        const { octokit, accessToken } = await getGitHubSession();
        const graphqlWithAuth = graphql.defaults({
          headers: { authorization: `token ${accessToken}` },
        });

        // ── Phase 2: Create the remote repository ──────────────────────────
        progress.report({ message: 'Creating Repo...' });
        const repo = await createRemoteRepo(octokit, repoName);

        // ── Phase 3: Push local code ───────────────────────────────────────
        progress.report({ message: 'Pushing Code...' });
        const authedRemote = buildAuthenticatedRemote(repo.cloneUrl, accessToken);
        await initAndPushGit(workspacePath, authedRemote);

        // ── Phase 4: Set up the Kanban board ───────────────────────────────
        progress.report({ message: 'Setting up Kanban...' });
        const board = await createKanbanBoard(graphqlWithAuth, repo.owner, repo.name);

        // ── Phase 5: Sync local TODOs as issues ────────────────────────────
        progress.report({ message: 'Syncing TODOs...' });
        const todos = await scanWorkspaceForTodos();
        for (const todo of todos) {
          const body = `Auto-generated from a TODO comment.\n\n**Location:** \`${todo.file}\`:${todo.line}`;
          await createIssueAndLink(
            octokit,
            graphqlWithAuth,
            repo.owner,
            repo.name,
            board.projectId,
            board.statusFieldId,
            board.todoOptionId,
            todo.text,
            body,
          );
        }

        return { repo, board, todoCount: todos.length };
      },
    ).then((result) => showSuccess(result.repo.htmlUrl, result.board.projectUrl, result.todoCount));
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    vscode.window.showErrorMessage(`Project Kickoff failed: ${message}`);
  }
}

/**
 * Show a completion notification with quick links to the repo and board.
 */
async function showSuccess(repoUrl: string, projectUrl: string, todoCount: number): Promise<void> {
  const openRepo = 'Open Repo';
  const openBoard = 'Open Project Board';

  const choice = await vscode.window.showInformationMessage(
    `Project Kickoff complete — pushed code and filed ${todoCount} TODO issue(s).`,
    openRepo,
    openBoard,
  );

  if (choice === openRepo) {
    vscode.env.openExternal(vscode.Uri.parse(repoUrl));
  } else if (choice === openBoard) {
    vscode.env.openExternal(vscode.Uri.parse(projectUrl));
  }
}
