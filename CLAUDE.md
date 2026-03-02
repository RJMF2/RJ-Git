## Project Overview

This is a GIT GUI desktop application built with Electron and Angular.

## Project Commands

- `npm run start`: Starts the development server
- `npm run build`: Builds the application
- `npm run electron:dev`: Runs the application in development mode
- `npm run electron:build`: Builds the application
- `npm run electron:package`: Packages the application



## Core Features

- Open and create repositories
- Stage, unstage, commit, and discard changes
- view commit history for each branch
- create,delete,switch and search for branches
- merge branches
- view diff between commits
- cherry-pick commits
- reset, revert commits
- search in commit history
- view diff between branches
- stash, pop, apply, drop stashes

## Tech Stack

- Electron
- Angular
- TypeScript
- Tailwind CSS
- Node.js

## Project Structure

- `electron/git.service.ts`: contains the git commands the electron executes using child_process
- `src/app/Services/`: contains the git services that the angular calls using IPC also it will contains many services for each set of features
- `src/app/Services/git-commit-commands.service.ts`: contains the git commands for commit and status related features like(stage, unstage, commit, discard changes, stash, pop, apply, drop, etc...)
- `src/app/Services/git-branch-commands.service.ts`: contains the git commands for branch related features like(create, delete, switch, search, merge, cherry-pick, reset, revert, etc...)
- `electron/main.ts`: contains the main process of the application
- `src/app/Components/`: contains the ui components of the application

## Claude Skills

- **Git Workflow**: Claude is equipped with a git workflow skill to manage version control operations. Read `.claude/skills/git-workflow/SKILL.md` for specific instructions on how Claude should handle commits, pushes, fetches, and branch management.
- **GitHub PR Management**: Claude can natively manage GitHub Pull Requests. Read `.claude/skills/github-pr/SKILL.md` for instructions on creating, reviewing, merging, and declining PRs via the `gh` CLI.

## Important Notes

- The application uses IPC (Inter-Process Communication) to communicate between the main process and the renderer process
- The application uses Node.js to interact with the file system and the Git API
- The application uses Tailwind CSS for styling
- The application uses TypeScript for type safety


