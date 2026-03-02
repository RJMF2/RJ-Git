import { contextBridge, ipcRenderer } from 'electron';

contextBridge.exposeInMainWorld('api', {
  // Repo management
  openFolder: () => ipcRenderer.invoke('dialog:openFolder'),
  openRepo: (path: string) => ipcRenderer.invoke('repo:open', path),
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
  gitLog: (branch: string) => ipcRenderer.invoke('git:log', branch),
  gitShowFiles: (commitHash: string) => ipcRenderer.invoke('git:show:files', commitHash),
  gitShowFileDiff: (commitHash: string, filePath: string) => ipcRenderer.invoke('git:show:file-diff', commitHash, filePath),

  // Git branches
  gitBranch: () => ipcRenderer.invoke('git:branch'),
  gitGetCurrentBranch: () => ipcRenderer.invoke('git:getCurrentBranch'),
  gitCheckout: (branch: string) => ipcRenderer.invoke('git:checkout', branch),
  gitBranchCreate: (branch: string) => ipcRenderer.invoke('git:branch:create', branch),
  gitBranchDelete: (branch: string) => ipcRenderer.invoke('git:branch:delete', branch),
  gitBranchSwitch: (branch: string) => ipcRenderer.invoke('git:branch:switch', branch),
  gitBranchSearch: (query: string) => ipcRenderer.invoke('git:branch:search', query),
  gitMerge: (branch: string) => ipcRenderer.invoke('git:merge', branch),

  // Cherry-pick / revert
  gitCherryPick: (commit: string) => ipcRenderer.invoke('git:cherry-pick', commit),
  gitRevert: (commit: string) => ipcRenderer.invoke('git:revert', commit),

  // Stash
  gitStash: () => ipcRenderer.invoke('git:stash'),
  gitStashList: () => ipcRenderer.invoke('git:stash:list'),
  gitPop: () => ipcRenderer.invoke('git:pop'),
  gitApply: (stash: string) => ipcRenderer.invoke('git:apply', stash),
  gitDrop: (stash: string) => ipcRenderer.invoke('git:drop', stash),
});
