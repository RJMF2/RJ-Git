export type ConflictOperation = 'merge' | 'rebase' | 'cherry-pick' | 'revert';

export interface MergeState {
  inProgress: boolean;
  operation: ConflictOperation;
  sourceBranch: string;
  targetBranch: string;
  conflictedFiles: ConflictedFile[];
}

export interface ConflictedFile {
  path: string;
  name: string;
  statusCode: string; // UU, AA, DD, AU, UA, DU, UD
  resolved: boolean;
}

export interface ThreeWayFileContent {
  base: string;
  ours: string;
  theirs: string;
  merged: string; // working copy with conflict markers
}

export type ConflictRegionType = 'context' | 'conflict';

export interface ContextRegion {
  type: 'context';
  lines: string[];
}

export interface ConflictRegion {
  type: 'conflict';
  oursLines: string[];
  baseLines: string[];
  theirsLines: string[];
}

export type MergeRegion = ContextRegion | ConflictRegion;

export type ChunkResolution = 'unresolved' | 'accept-ours' | 'accept-theirs' | 'accept-both' | 'manual';

export interface MergeChunk {
  id: number;
  type: 'context' | 'conflict';
  oursLines: string[];
  theirsLines: string[];
  baseLines: string[];
  resolution: ChunkResolution;
  manualContent?: string;
}

export type MergeLineSide = 'left' | 'center' | 'right';
export type MergeLineType = 'context' | 'added' | 'removed' | 'conflict' | 'resolved' | 'empty';

export interface MergePaneLine {
  lineNumber: number | null;
  content: string;
  type: MergeLineType;
}

export interface AlignedRow {
  leftLine: MergePaneLine;
  centerLine: MergePaneLine;
  rightLine: MergePaneLine;
  chunkId: number;
  isConflict: boolean;
  isFirstRowOfChunk: boolean;
}

export interface ConflictOperationResult {
  success: boolean;
  message: string;
  hasConflicts: boolean;
}
