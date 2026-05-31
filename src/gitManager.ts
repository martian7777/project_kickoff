import simpleGit, { SimpleGit } from 'simple-git';

/**
 * Build an OAuth-tokenized clone URL so that `git push` can authenticate
 * non-interactively. The token is embedded into the HTTPS remote, e.g.
 * `https://x-access-token:<token>@github.com/owner/repo.git`.
 *
 * @param cloneUrl    The plain HTTPS clone URL returned by the GitHub API.
 * @param accessToken The OAuth token from the authenticated session.
 */
export function buildAuthenticatedRemote(cloneUrl: string, accessToken: string): string {
  return cloneUrl.replace('https://', `https://x-access-token:${accessToken}@`);
}

/**
 * Initialize a Git repository in `workspacePath` (if needed), stage and commit
 * everything, wire up the `origin` remote, rename the current branch to `main`,
 * and push with upstream tracking.
 *
 * This function is idempotent about initialization (it will not re-init an
 * existing repo) but always creates a fresh "Initial commit" — it is intended
 * for kicking off brand-new projects.
 *
 * @param workspacePath Absolute path to the workspace root.
 * @param remoteUrl     The (optionally tokenized) remote URL to push to.
 */
export async function initAndPushGit(workspacePath: string, remoteUrl: string): Promise<void> {
  const git: SimpleGit = simpleGit(workspacePath);

  // 1. Initialize only if this is not already a repo.
  const isRepo = await git.checkIsRepo();
  if (!isRepo) {
    await git.init();
  }

  // 2. Stage everything and create the initial commit.
  await git.add('.');
  await git.commit('Initial commit from Project Kickoff');

  // 3. Ensure the `origin` remote points at our new repo.
  const remotes = await git.getRemotes();
  if (remotes.some((r) => r.name === 'origin')) {
    await git.remote(['set-url', 'origin', remoteUrl]);
  } else {
    await git.addRemote('origin', remoteUrl);
  }

  // 4. Normalize the branch name to `main`.
  await git.branch(['-M', 'main']);

  // 5. Push with upstream tracking.
  await git.push(['-u', 'origin', 'main']);
}
