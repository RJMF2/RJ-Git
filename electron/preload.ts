import { contextBridge, ipcRenderer } from 'electron';

contextBridge.exposeInMainWorld('api', {
  // Repo management
  openFolder: () => ipcRenderer.invoke('dialog:openFolder'),
  openRepo: (path: string) => ipcRenderer.invoke('repo:open', path),
  addSafeDirectory: (path: string) => ipcRenderer.invoke('repo:addSafeDirectory', path),
  getCurrentRepo: () => ipcRenderer.invoke('repo:getCurrent'),
  getRecentRepos: () => ipcRenderer.invoke('repo:getRecentRepos'),
  removeRecentRepo: (path: string) => ipcRenderer.invoke('repo:removeRecentRepo', path),

  // Git status & commit
  gitStatus: () => ipcRenderer.invoke('git:status'),
  gitCommit: (message: string) => ipcRenderer.invoke('git:commit', message),
  gitAdd: (files: string[]) => ipcRenderer.invoke('git:add', files),
  gitReset: (files: string[]) => ipcRenderer.invoke('git:reset', files),
  gitDiscard: (files: string[]) => ipcRenderer.invoke('git:discard', files),
  gitDiff: (files: string[]) => ipcRenderer.invoke('git:diff', files),
  gitDiffStaged: (files: string[]) => ipcRenderer.invoke('git:diff:staged', files),

  // Git log & history
  gitLog: (branch: string, skip = 0) => ipcRenderer.invoke('git:log', branch, skip),
  gitShowFiles: (commitHash: string) => ipcRenderer.invoke('git:show:files', commitHash),
  gitShowFileDiff: (commitHash: string, filePath: string) => ipcRenderer.invoke('git:show:file-diff', commitHash, filePath),

  // Git branches
  gitBranch: () => ipcRenderer.invoke('git:branch'),
  gitGetCurrentBranch: () => ipcRenderer.invoke('git:getCurrentBranch'),
  gitCheckout: (branch: string) => ipcRenderer.invoke('git:checkout', branch),
  gitBranchCreate: (branch: string) => ipcRenderer.invoke('git:branch:create', branch),
  gitBranchDelete: (branch: string) => ipcRenderer.invoke('git:branch:delete', branch),
  gitBranchSwitch: (branch: string) => ipcRenderer.invoke('git:branch:switch', branch),
  gitBranchCheckoutRemote: (branch: string) => ipcRenderer.invoke('git:branch:checkout-remote', branch),
  gitBranchSearch: (query: string) => ipcRenderer.invoke('git:branch:search', query),
  gitBranchRename: (oldName: string, newName: string) => ipcRenderer.invoke('git:branch:rename', oldName, newName),
  gitRebase: (branch: string) => ipcRenderer.invoke('git:rebase', branch),
  gitPull: (branch: string) => ipcRenderer.invoke('git:pull', branch),
  gitPush: (branch: string) => ipcRenderer.invoke('git:push', branch),
  gitForcePush: (branch: string) => ipcRenderer.invoke('git:push:force', branch),
  gitMerge: (branch: string) => ipcRenderer.invoke('git:merge', branch),

  // Cherry-pick / revert / reset / checkout
  gitCherryPick: (commit: string) => ipcRenderer.invoke('git:cherry-pick', commit),
  gitRevert: (commit: string) => ipcRenderer.invoke('git:revert', commit),
  gitResetToCommit: (hash: string, mode: string) => ipcRenderer.invoke('git:reset:commit', hash, mode),
  gitCheckoutRevision: (hash: string) => ipcRenderer.invoke('git:checkout:revision', hash),

  // Stash
  gitStash: (message?: string) => ipcRenderer.invoke('git:stash', message),
  gitStashList: () => ipcRenderer.invoke('git:stash:list'),
  gitPop: () => ipcRenderer.invoke('git:pop'),
  gitApply: (stash: string) => ipcRenderer.invoke('git:apply', stash),
  gitDrop: (stash: string) => ipcRenderer.invoke('git:drop', stash),
  gitStashShowFiles: (stash: string) => ipcRenderer.invoke('git:stash:show-files', stash),
  gitStashFileDiff: (stash: string, filePath: string) => ipcRenderer.invoke('git:stash:file-diff', stash, filePath),

  // Conflict resolution
  gitConflictGetMergeState: () => ipcRenderer.invoke('git:conflict:getMergeState'),
  gitConflictGetFileVersions: (filePath: string) => ipcRenderer.invoke('git:conflict:getFileVersions', filePath),
  gitConflictWriteResolved: (filePath: string, content: string) => ipcRenderer.invoke('git:conflict:writeResolved', filePath, content),
  gitConflictMarkResolved: (filePath: string) => ipcRenderer.invoke('git:conflict:markResolved', filePath),
  gitConflictAbort: (operation: string) => ipcRenderer.invoke('git:conflict:abort', operation),
  gitConflictContinue: (operation: string) => ipcRenderer.invoke('git:conflict:continue', operation),
  gitConflictAcceptFile: (filePath: string, side: string) => ipcRenderer.invoke('git:conflict:acceptFile', filePath, side),

  // Sync status
  gitSyncStatus: () => ipcRenderer.invoke('git:sync:status'),
  gitFetchPrune: () => ipcRenderer.invoke('git:fetch:prune'),
});
