import * as vscode from 'vscode';
import { Octokit } from '@octokit/rest';

/**
 * The set of OAuth scopes Project Kickoff needs:
 *  - `repo`        : create repositories and issues.
 *  - `project`     : create and mutate Projects V2 boards.
 *  - `user:email`  : read the authenticated user's identity.
 */
const GITHUB_SCOPES = ['repo', 'project', 'user:email'];

/**
 * The result of a successful GitHub authentication.
 *
 * We expose both a ready-to-use REST client and the raw access token, because
 * the GraphQL helper (`@octokit/graphql`) is constructed separately with the
 * token in the orchestration layer.
 */
export interface GitHubAuth {
  /** Initialized REST client, authenticated as the signed-in user. */
  octokit: Octokit;
  /** Raw OAuth access token — required to build the GraphQL client. */
  accessToken: string;
  /** Convenience copy of the authenticated user's login/handle. */
  account: string;
}

/**
 * Prompt the user (if necessary) to sign in to GitHub via VS Code's built-in
 * authentication provider, and return an authenticated REST client plus the
 * raw token.
 *
 * @throws If the user cancels the sign-in flow or no session is returned.
 */
export async function getGitHubSession(): Promise<GitHubAuth> {
  const session = await vscode.authentication.getSession('github', GITHUB_SCOPES, {
    createIfNone: true,
  });

  if (!session) {
    throw new Error('GitHub sign-in was cancelled or no session is available.');
  }

  const accessToken = session.accessToken;
  const octokit = new Octokit({ auth: accessToken });

  return {
    octokit,
    accessToken,
    account: session.account.label,
  };
}
