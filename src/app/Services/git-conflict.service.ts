import { Injectable } from '@angular/core';
import {
  MergeState,
  ThreeWayFileContent,
  MergeRegion,
  MergeChunk,
  AlignedRow,
  MergePaneLine,
  ConflictOperation,
} from '../Models/conflict.models';

@Injectable({
  providedIn: 'root',
})
export class GitConflictService {
  async getMergeState(): Promise<MergeState> {
    return await window.api.gitConflictGetMergeState();
  }

  async getFileVersions(filePath: string): Promise<ThreeWayFileContent> {
    return await window.api.gitConflictGetFileVersions(filePath);
  }

  async writeResolvedFile(filePath: string, content: string): Promise<void> {
    await window.api.gitConflictWriteResolved(filePath, content);
  }

  async markFileResolved(filePath: string): Promise<void> {
    await window.api.gitConflictMarkResolved(filePath);
  }

  async abortOperation(operation: ConflictOperation): Promise<void> {
    await window.api.gitConflictAbort(operation);
  }

  async continueOperation(operation: ConflictOperation): Promise<void> {
    await window.api.gitConflictContinue(operation);
  }

  async acceptEntireFile(filePath: string, side: 'ours' | 'theirs'): Promise<void> {
    await window.api.gitConflictAcceptFile(filePath, side);
  }

  /**
   * Parse conflict markers from working copy content.
   * Supports both merge and diff3 styles (with ||||||| base separator).
   */
  parseConflictMarkers(content: string): MergeRegion[] {
    const lines = content.split('\n');
    const regions: MergeRegion[] = [];
    let contextLines: string[] = [];
    let i = 0;

    while (i < lines.length) {
      if (lines[i].startsWith('<<<<<<<')) {
        // Flush context
        if (contextLines.length > 0) {
          regions.push({ type: 'context', lines: [...contextLines] });
          contextLines = [];
        }

        const oursLines: string[] = [];
        const baseLines: string[] = [];
        const theirsLines: string[] = [];
        let section: 'ours' | 'base' | 'theirs' = 'ours';

        i++; // skip <<<<<<< line
        while (i < lines.length) {
          if (lines[i].startsWith('|||||||')) {
            section = 'base';
            i++;
            continue;
          }
          if (lines[i].startsWith('=======')) {
            section = 'theirs';
            i++;
            continue;
          }
          if (lines[i].startsWith('>>>>>>>')) {
            i++;
            break;
          }

          if (section === 'ours') oursLines.push(lines[i]);
          else if (section === 'base') baseLines.push(lines[i]);
          else theirsLines.push(lines[i]);
          i++;
        }

        regions.push({ type: 'conflict', oursLines, baseLines, theirsLines });
      } else {
        contextLines.push(lines[i]);
        i++;
      }
    }

    if (contextLines.length > 0) {
      regions.push({ type: 'context', lines: contextLines });
    }

    return regions;
  }

  /**
   * Convert parsed regions into MergeChunks with resolution tracking.
   */
  regionsToChunks(regions: MergeRegion[]): MergeChunk[] {
    return regions.map((region, idx) => {
      if (region.type === 'context') {
        return {
          id: idx,
          type: 'context' as const,
          oursLines: region.lines,
          theirsLines: region.lines,
          baseLines: region.lines,
          resolution: 'unresolved' as const,
        };
      } else {
        return {
          id: idx,
          type: 'conflict' as const,
          oursLines: region.oursLines,
          theirsLines: region.theirsLines,
          baseLines: region.baseLines,
          resolution: 'unresolved' as const,
        };
      }
    });
  }

  /**
   * Build aligned rows from chunks for scroll-synced three-pane rendering.
   */
  buildAlignedRows(chunks: MergeChunk[]): AlignedRow[] {
    const rows: AlignedRow[] = [];
    let leftLineNum = 1;
    let rightLineNum = 1;
    let centerLineNum = 1;

    for (const chunk of chunks) {
      if (chunk.type === 'context') {
        for (let i = 0; i < chunk.oursLines.length; i++) {
          rows.push({
            leftLine: { lineNumber: leftLineNum++, content: chunk.oursLines[i], type: 'context' },
            centerLine: { lineNumber: centerLineNum++, content: chunk.oursLines[i], type: 'context' },
            rightLine: { lineNumber: rightLineNum++, content: chunk.theirsLines[i], type: 'context' },
            chunkId: chunk.id,
            isConflict: false,
            isFirstRowOfChunk: i === 0,
          });
        }
      } else {
        // Conflict chunk
        const resolvedLines = this.getResolvedLines(chunk);
        const leftLines = chunk.oursLines;
        const rightLines = chunk.theirsLines;
        const maxLen = Math.max(leftLines.length, rightLines.length, resolvedLines.length);

        const lineType = this.getLineTypeForResolution(chunk.resolution);

        for (let i = 0; i < maxLen; i++) {
          const hasLeft = i < leftLines.length;
          const hasRight = i < rightLines.length;
          const hasCenter = i < resolvedLines.length;

          rows.push({
            leftLine: hasLeft
              ? { lineNumber: leftLineNum++, content: leftLines[i], type: chunk.resolution === 'unresolved' ? 'conflict' : 'added' }
              : { lineNumber: null, content: '', type: 'empty' },
            centerLine: hasCenter
              ? { lineNumber: centerLineNum++, content: resolvedLines[i], type: lineType }
              : { lineNumber: null, content: '', type: 'empty' },
            rightLine: hasRight
              ? { lineNumber: rightLineNum++, content: rightLines[i], type: chunk.resolution === 'unresolved' ? 'conflict' : 'added' }
              : { lineNumber: null, content: '', type: 'empty' },
            chunkId: chunk.id,
            isConflict: true,
            isFirstRowOfChunk: i === 0,
          });
        }
      }
    }

    return rows;
  }

  /**
   * Get the resolved content lines for a chunk based on its resolution.
   */
  getResolvedLines(chunk: MergeChunk): string[] {
    switch (chunk.resolution) {
      case 'accept-ours':
        return chunk.oursLines;
      case 'accept-theirs':
        return chunk.theirsLines;
      case 'accept-both':
        return [...chunk.oursLines, ...chunk.theirsLines];
      case 'manual':
        return (chunk.manualContent ?? '').split('\n');
      case 'unresolved':
      default:
        return [];
    }
  }

  private getLineTypeForResolution(resolution: string): 'resolved' | 'conflict' | 'context' {
    if (resolution === 'unresolved') return 'conflict';
    return 'resolved';
  }

  /**
   * Build the final merged file content from chunks.
   */
  buildResolvedContent(chunks: MergeChunk[]): string {
    const parts: string[] = [];

    for (const chunk of chunks) {
      if (chunk.type === 'context') {
        parts.push(chunk.oursLines.join('\n'));
      } else {
        const resolved = this.getResolvedLines(chunk);
        if (resolved.length > 0) {
          parts.push(resolved.join('\n'));
        }
        // If unresolved, we skip it (or could keep markers — skipping for clean output)
      }
    }

    return parts.join('\n');
  }

  /**
   * Check if all conflict chunks are resolved.
   */
  allChunksResolved(chunks: MergeChunk[]): boolean {
    return chunks.filter(c => c.type === 'conflict').every(c => c.resolution !== 'unresolved');
  }
}
