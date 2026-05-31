import { Octokit } from '@octokit/rest';
import { graphql } from '@octokit/graphql';

/** A GraphQL client pre-authenticated with the user's token. */
export type GraphQlClient = typeof graphql;

/** Details of the freshly created remote repository. */
export interface RemoteRepo {
  /** Browser URL, e.g. https://github.com/owner/repo */
  htmlUrl: string;
  /** HTTPS clone URL, e.g. https://github.com/owner/repo.git */
  cloneUrl: string;
  /** Repository name (without owner). */
  name: string;
  /** Owner login/handle. */
  owner: string;
}

/** Identifiers describing the created Kanban board. */
export interface KanbanBoard {
  /** Node ID of the ProjectV2. */
  projectId: string;
  /** Browser URL of the project board. */
  projectUrl: string;
  /** Node ID of the SINGLE_SELECT "Status" field. */
  statusFieldId: string;
  /** Node ID of the "Todo" option within the Status field. */
  todoOptionId: string;
}

/**
 * Create a brand-new public repository on the authenticated user's account.
 */
export async function createRemoteRepo(octokit: Octokit, repoName: string): Promise<RemoteRepo> {
  const { data } = await octokit.rest.repos.createForAuthenticatedUser({
    name: repoName,
    private: false,
    auto_init: false,
  });

  return {
    htmlUrl: data.html_url,
    cloneUrl: data.clone_url,
    name: data.name,
    owner: data.owner.login,
  };
}

/** Shape of the GraphQL response when resolving owner + repo node IDs. */
interface RepoNodeIdsResponse {
  repository: {
    id: string;
    owner: { id: string };
  };
}

/** Shape of the createProjectV2 mutation response. */
interface CreateProjectResponse {
  createProjectV2: {
    projectV2: { id: string; url: string };
  };
}

/** A single returned option after creating the Status field. */
interface FieldOption {
  id: string;
  name: string;
}

/** Shape of the createProjectV2Field mutation response. */
interface CreateFieldResponse {
  createProjectV2Field: {
    projectV2Field: {
      id: string;
      options: FieldOption[];
    };
  };
}

/**
 * Create a Projects V2 board linked to the given repository and add a
 * SINGLE_SELECT "Status" field with "Todo", "In Progress" and "Done" options.
 *
 * Returns the project ID plus the Status field ID and the "Todo" option ID,
 * both of which are required to file new issues into the Todo column.
 */
export async function createKanbanBoard(
  graphqlWithAuth: GraphQlClient,
  ownerName: string,
  repoName: string,
): Promise<KanbanBoard> {
  // 1. Resolve the owner node ID and repository node ID.
  const ids = await graphqlWithAuth<RepoNodeIdsResponse>(
    `query($owner: String!, $name: String!) {
      repository(owner: $owner, name: $name) {
        id
        owner { id }
      }
    }`,
    { owner: ownerName, name: repoName },
  );

  const ownerId = ids.repository.owner.id;
  const repositoryId = ids.repository.id;

  // 2. Create the project, linking it to the repository.
  const created = await graphqlWithAuth<CreateProjectResponse>(
    `mutation($ownerId: ID!, $title: String!, $repositoryId: ID!) {
      createProjectV2(input: {
        ownerId: $ownerId,
        title: $title,
        repositoryId: $repositoryId
      }) {
        projectV2 { id url }
      }
    }`,
    { ownerId, title: `${repoName} Board`, repositoryId },
  );

  const projectId = created.createProjectV2.projectV2.id;
  const projectUrl = created.createProjectV2.projectV2.url;

  // 3. Create the SINGLE_SELECT "Status" field with the three columns.
  //    ProjectV2SingleSelectFieldOptionInput requires name, color and description.
  const field = await graphqlWithAuth<CreateFieldResponse>(
    `mutation($projectId: ID!, $options: [ProjectV2SingleSelectFieldOptionInput!]!) {
      createProjectV2Field(input: {
        projectId: $projectId,
        dataType: SINGLE_SELECT,
        name: "Status",
        singleSelectOptions: $options
      }) {
        projectV2Field {
          ... on ProjectV2SingleSelectField {
            id
            options { id name }
          }
        }
      }
    }`,
    {
      projectId,
      options: [
        { name: 'Todo', color: 'GRAY', description: 'Not started yet' },
        { name: 'In Progress', color: 'YELLOW', description: 'Being worked on' },
        { name: 'Done', color: 'GREEN', description: 'Completed' },
      ],
    },
  );

  const statusFieldId = field.createProjectV2Field.projectV2Field.id;
  const todoOption = field.createProjectV2Field.projectV2Field.options.find(
    (o) => o.name === 'Todo',
  );

  if (!todoOption) {
    throw new Error('Failed to locate the "Todo" option on the new Status field.');
  }

  return { projectId, projectUrl, statusFieldId, todoOptionId: todoOption.id };
}

/** Shape of the addProjectV2ItemById mutation response. */
interface AddItemResponse {
  addProjectV2ItemById: {
    item: { id: string };
  };
}

/**
 * Create a GitHub issue, add it to the project board, and set its Status to
 * "Todo".
 *
 * Note: setting the single-select value requires BOTH the field ID and the
 * option ID, so `statusFieldId` is threaded through from `createKanbanBoard`.
 */
export async function createIssueAndLink(
  octokit: Octokit,
  graphqlWithAuth: GraphQlClient,
  owner: string,
  repo: string,
  projectId: string,
  statusFieldId: string,
  todoOptionId: string,
  title: string,
  body: string,
): Promise<void> {
  // 1. Create the issue via REST and grab its node ID.
  const { data: issue } = await octokit.rest.issues.create({ owner, repo, title, body });
  const contentId = issue.node_id;

  // 2. Add the issue to the project board.
  const added = await graphqlWithAuth<AddItemResponse>(
    `mutation($projectId: ID!, $contentId: ID!) {
      addProjectV2ItemById(input: { projectId: $projectId, contentId: $contentId }) {
        item { id }
      }
    }`,
    { projectId, contentId },
  );

  const itemId = added.addProjectV2ItemById.item.id;

  // 3. Move the item into the "Todo" column.
  await graphqlWithAuth(
    `mutation($projectId: ID!, $itemId: ID!, $fieldId: ID!, $optionId: String!) {
      updateProjectV2ItemFieldValue(input: {
        projectId: $projectId,
        itemId: $itemId,
        fieldId: $fieldId,
        value: { singleSelectOptionId: $optionId }
      }) {
        projectV2Item { id }
      }
    }`,
    { projectId, itemId, fieldId: statusFieldId, optionId: todoOptionId },
  );
}
