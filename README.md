# 🚀 Project Kickoff

[![VS Code Extension](https://img.shields.io/badge/VS%20Code-Extension-blue?logo=visual-studio-code&logoColor=white)](https://marketplace.visualstudio.com/)
[![GitHub API](https://img.shields.io/badge/GitHub-GraphQL%20%26%20REST-lightgrey?logo=github&logoColor=white)](https://docs.github.com/)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![TypeScript](https://img.shields.io/badge/Language-TypeScript-blue?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)

**Project Kickoff** is an all-in-one VS Code extension designed to accelerate your development workflow. With a single command, it handles all the tedious boilerplate of starting a new project: authenticating with GitHub, creating a remote repository, pushing your local code, setting up a Projects V2 Kanban board, scanning your workspace for `TODO` comments, and syncing them directly as tracked project issues.

---

## 🌟 Key Features

*   **🔐 Seamless Authentication**: Leverages VS Code's native GitHub authentication provider—no manual PAT (Personal Access Token) generation or copy-pasting required.
*   **📦 Instant Repo Creation**: Automatically provisions a public repository under your GitHub account.
*   **📤 Auto Git Push**: Smart repository initialization. It stages files, commits them, sets up a secure tokenized remote, and pushes to `main` with upstream tracking automatically.
*   **📋 Projects V2 Kanban Setup**: Provisions a dynamic, modern GitHub Projects V2 board linked directly to your new repository, complete with custom **Todo**, **In Progress**, and **Done** columns.
*   **🔍 Workspace TODO Scanner**: Performs a lightning-fast scan of your codebase (ignoring `node_modules` and `.git`) to locate code comments matching `// TODO:` or `# TODO:`.
*   **🔄 Automatic Issue Syncing**: Automatically creates GitHub issues for every discovered TODO item and populates them directly into your new Kanban board's **Todo** column.

---

## 🛠️ How It Works (Workflow)

```mermaid
graph TD
    A[Start: Trigger Command] --> B[1. Authenticate with GitHub]
    B --> C[2. Create Remote Repository]
    C --> D[3. Init Local Git & Push to Main]
    D --> E[4. Create Projects V2 Kanban Board]
    E --> F[5. Scan Workspace for TODO Comments]
    F --> G[6. Sync TODOs as Issues on Kanban Board]
    G --> H[End: Show Success & Direct Links]
    
    style A fill:#4CAF50,stroke:#388E3C,stroke-width:2px,color:#fff
    style B fill:#2196F3,stroke:#1976D2,stroke-width:1px,color:#fff
    style C fill:#2196F3,stroke:#1976D2,stroke-width:1px,color:#fff
    style D fill:#2196F3,stroke:#1976D2,stroke-width:1px,color:#fff
    style E fill:#2196F3,stroke:#1976D2,stroke-width:1px,color:#fff
    style F fill:#2196F3,stroke:#1976D2,stroke-width:1px,color:#fff
    style G fill:#2196F3,stroke:#1976D2,stroke-width:1px,color:#fff
    style H fill:#4CAF50,stroke:#388E3C,stroke-width:2px,color:#fff
```

---

## 🚀 Getting Started

### 📋 Prerequisites

Before running the extension, ensure that:
1. You have a folder or workspace open in VS Code.
2. You have Git installed locally.
3. You have a GitHub account.

### ⚡ Running the Kickoff

1. Open the VS Code Command Palette (`Ctrl+Shift+P` on Windows/Linux or `Cmd+Shift+P` on macOS).
2. Search for and select:
   ```text
   Project Kickoff: Initialize & Sync All
   ```
3. Enter your desired repository name when prompted.
4. Approve the GitHub Authentication request in VS Code.
5. Sit back and watch the progress notification compile your repo, push code, and set up your board!

> [!NOTE]
> When prompted for GitHub authentication, the extension will request the following OAuth scopes:
> *   `repo`: To create the repository and register issues.
> *   `project`: To build and customize the Projects V2 board.
> *   `user:email`: To fetch your profile details.

---

## 🔍 TODO Pattern Matching

The extension searches all readable files in your workspace using the following pattern:
*   `// TODO: <your issue title>`
*   `# TODO: <your issue title>`

#### Example:
If you have a file named `src/index.ts` containing:
```typescript
// TODO: Implement rate limiting middleware
```
The extension will:
1. Create a GitHub issue titled: `Implement rate limiting middleware`.
2. Populate the issue body with the exact location reference:
   ```markdown
   Auto-generated from a TODO comment.

   **Location:** `src/index.ts`:12
   ```
3. Link and place it under the **Todo** column in your new Kanban board.

---

## 🛠️ Developer Setup & Contribution

If you want to run or modify Project Kickoff locally, follow these steps:

### Setup Repository

1. Clone this repository to your local machine.
2. Install the necessary dependencies:
   ```bash
   npm install
   ```
3. Open the repository in VS Code.

### Launching the Extension

1. Press `F5` in VS Code to launch a new **Extension Development Host** window.
2. In the new window, open any folder containing code and `TODO` comments.
3. Open the Command Palette and run `Project Kickoff: Initialize & Sync All` to test your changes.

### Available Scripts

*   `npm run compile`: Compile the TypeScript files once.
*   `npm run watch`: Compile the TypeScript files in watch mode (ideal for development).
*   `npm run lint`: Run ESLint to check for code formatting issues.

---

## 📄 License

This project is licensed under the MIT License. See the [LICENSE](LICENSE) file for more details.
