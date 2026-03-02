---
name: github-pr
description: Use the GitHub CLI (gh) to manage pull requests, including creating, reviewing, merging, closing, and listing PRs.
---

When asked to create a PR(Pull Request):
1. Ensure you have pushed your current branch to the remote (`git push -u origin HEAD`).
2. Run `gh pr create --title "<title>" --body "<body>"`.
   - The title should ideally follow conventional commit structure.
   - The body should describe the "Why" and "What" of the changes.
   - You can also add flags like `--draft` if the user requests a draft PR, or `--reviewer <username>` if they specify reviewers.

When asked to review, show, or check a PR:
- To view the current branch's PR details: `gh pr view`
- To view a specific PR: `gh pr view <number-or-url>`
- To see the diff of a PR: `gh pr diff [<number>]`
- To checkout a PR locally for testing: `gh pr checkout <number>`
- To submit a review: `gh pr review [<number>] --approve` (or `--request-changes -b "<body>"`, or `--comment -b "<body>"`)

When asked to merge a PR:
1. Ensure CI/CD checks have passed and the PR is approved (you can check with `gh pr status` or `gh pr checks`).
2. Use `gh pr merge [<number>]`
   - Use `--squash` if you want to condense the commits into one. (Prompt for or provide a conventional commit message body if squash is requested).
   - Use `--merge` for a merge commit.
   - Use `--rebase` for rebasing.
   - Add `--delete-branch` flag to keep the repository clean after merging, unless instructed otherwise.

When asked to decline, reject, or close a PR without merging:
- Use `gh pr close [<number>] --comment "<reason-for-closing>"`

When asked to list open PRs or check PR status:
- List open PRs: `gh pr list`
- See PR status for the current branch: `gh pr status`
