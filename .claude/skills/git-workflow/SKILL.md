---
name: git-workflow
description: Provides instructions and safety guidelines for managing version control operations within the project using the native git CLI.
---

# Git Workflow Skill for Claude

## Overview
This skill provides instructions and safety guidelines for Claude to manage version control operations within the project using the native `git` CLI.

## Permissions and Safety
- ALWAYS use `--force-with-lease` when force pushing. NEVER use `--force` or `-f`.
- When switching branches with uncommitted changes, ALWAYS stash or commit them first unless explicitly told otherwise.
- Avoid committing directly to `main` or `master` unless explicitly requested. Prefer creating a new branch.
- When resolving merge conflicts, always carefully inspect both incoming and current changes before staging.
- Never commit secrets, API keys, or large binary files not already tracked.

## Supported Operations

### 1. Committing Changes
When asked to save or commit work:
1. Review the changes using `git status` and `git diff`.
2. Stage relevant files using `git add <files>`.
3. Create a commit strictly following the [Conventional Commits v1.0.0](https://www.conventionalcommits.org/en/v1.0.0/) specification:
   - Format: `<type>[optional scope]: <description> [optional body] [optional footer(s)]`
   - **Allowed Types**: 
     - `feat`: A new feature
     - `fix`: A bug fix
     - `build`, `chore`, `ci`, `docs`, `style`, `refactor`, `perf`, `test`
   - **Scope**: Optional, noun describing the section of the codebase (e.g., `feat(parser): add ability to parse arrays`)
   - **Breaking Changes**: Indicate with `!` before the colon (e.g., `feat!: drop node 6 support`) OR with a `BREAKING CHANGE: <description>` footer.
   - **Description**: Short summary, lower case, imperative mood.
   - Example 1: `feat(api): send an email to the customer when a product is shipped`
   - Example 2: `fix: prevent racing of requests`
   - Use `git commit -m "<message>"` for simple commits. For commits with bodies/footers, use multiple `-m` flags or pipe the message.

### 2. Pushing Code
When asked to push changes to the remote repository:
1. Check current branch and remote tracking using `git status` and `git branch -vv`.
2. Push changes using `git push`.
3. If the remote branch doesn't exist yet, use `git push -u origin <branch-name>`.

### 3. Fetching and Pulling
When asked to sync, fetch, or pull from github/remote:
1. Use `git fetch origin` to get the latest remote updates.
2. If pulling, use `git pull --rebase origin <branch-name>` to integrate changes cleanly, unless regular merge is specifically requested.
3. Check `git status` afterwards to ensure working directory is clean.

### 4. Branch Management
- Create and switch to a new branch: `git checkout -b <branch-name>`
- Switch branches: `git checkout <branch-name>`
- List branches: `git branch -a`
- Delete local branch: `git branch -d <branch-name>`

### 5. Reviewing History
- View recent commits: `git log --oneline -n 10`
- View specific commit changes: `git show <commit-hash>`
- Check differences before committing: `git diff --cached`

## Execution Flow
When the user asks you to perform a git operation:
1. Use the terminal to execute the appropriate git commands.
2. Run them step-by-step.
3. Verify the success of each step (e.g., checking `git status` after a pull or commit) before proceeding to the next.
