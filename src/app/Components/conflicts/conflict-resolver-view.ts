import { Component, OnInit, signal, computed } from '@angular/core';
import { Router } from '@angular/router';
import { ConflictToolbarComponent } from './conflict-toolbar/conflict-toolbar';
import { ConflictFileListComponent } from './conflict-file-list/conflict-file-list';
import { MergeEditorComponent } from './merge-editor/merge-editor';
import { GitConflictService } from '../../Services/git-conflict.service';
import { RepoService } from '../../Services/repo.service';
import { SvgIconComponent } from '../shared/svg-icon/svg-icon';
import { ToastService } from '../../Services/toast.service';
import {
  MergeState,
  ConflictedFile,
  MergeChunk,
  ChunkResolution,
  ConflictOperation,
  AlignedRow,
} from '../../Models/conflict.models';

@Component({
  selector: 'app-conflict-resolver-view',
  imports: [ConflictToolbarComponent, ConflictFileListComponent, MergeEditorComponent, SvgIconComponent],
  template: `
    <div class="flex flex-col h-full overflow-hidden">
      @if (loading()) {
        <div class="flex items-center justify-center h-full">
          <app-svg-icon name="spinner" class="w-6 h-6 animate-spin text-accent" />
        </div>
      } @else if (!mergeState() || !mergeState()!.inProgress) {
        <div class="flex items-center justify-center h-full text-text-secondary text-sm">
          No conflicts to resolve
        </div>
      } @else {
        <!-- Conflict toolbar -->
        <app-conflict-toolbar
          [operation]="mergeState()!.operation"
          [sourceBranch]="mergeState()!.sourceBranch"
          [targetBranch]="mergeState()!.targetBranch"
          [totalConflicts]="totalConflicts()"
          [unresolvedCount]="unresolvedFileCount()"
          [allResolved]="allFilesResolved()"
          (prevConflict)="navigatePrevConflict()"
          (nextConflict)="navigateNextConflict()"
          (applyNonConflicting)="applyAllNonConflicting()"
          (abort)="onAbort()"
          (continueOp)="onContinue()"
        />

        <!-- Main content: file list + editor -->
        <div class="flex flex-1 overflow-hidden">
          <!-- File list sidebar -->
          <div class="w-72 min-w-[240px] border-r border-border shrink-0">
            <app-conflict-file-list
              [files]="conflictedFiles()"
              [selectedPath]="selectedFilePath()"
              (fileSelect)="selectFile($event)"
              (acceptOurs)="acceptFileOurs($event)"
              (acceptTheirs)="acceptFileTheirs($event)"
            />
          </div>

          <!-- Merge editor -->
          <div class="flex-1 overflow-hidden">
            @if (editorLoading()) {
              <div class="flex items-center justify-center h-full">
                <app-svg-icon name="spinner" class="w-5 h-5 animate-spin text-accent" />
              </div>
            } @else {
              <app-merge-editor
                [chunks]="currentChunks()"
                (chunkResolved)="onChunkResolved($event)"
                (centerEdited)="onCenterEdited($event)"
              />
            }
          </div>
        </div>

      }
    </div>
  `,
})
export class ConflictResolverViewComponent implements OnInit {
  loading = signal(false);
  editorLoading = signal(false);
  mergeState = signal<MergeState | null>(null);
  conflictedFiles = signal<ConflictedFile[]>([]);
  selectedFilePath = signal('');
  currentChunks = signal<MergeChunk[]>([]);
  currentConflictIndex = signal(0);

  totalConflicts = computed(() => this.conflictedFiles().length);

  unresolvedFileCount = computed(() =>
    this.conflictedFiles().filter(f => !f.resolved).length
  );

  allFilesResolved = computed(() =>
    this.conflictedFiles().length > 0 && this.conflictedFiles().every(f => f.resolved)
  );

  constructor(
    private conflictService: GitConflictService,
    private repoService: RepoService,
    private router: Router,
    private toastService: ToastService,
  ) {}

  async ngOnInit(): Promise<void> {
    await this.loadMergeState();
  }

  private async loadMergeState(): Promise<void> {
    this.loading.set(true);
    try {
      const state = await this.conflictService.getMergeState();
      this.mergeState.set(state);
      if (!state.inProgress) {
        this.router.navigate(['/changes']);
        return;
      }
      this.conflictedFiles.set(state.conflictedFiles);

      // Auto-select first unresolved file
      const firstUnresolved = state.conflictedFiles.find(f => !f.resolved);
      if (firstUnresolved) {
        await this.selectFile(firstUnresolved.path);
      }
    } catch (e: unknown) {
      this.toastService.error(e instanceof Error ? e.message : String(e));
    } finally {
      this.loading.set(false);
    }
  }

  async selectFile(filePath: string): Promise<void> {
    this.selectedFilePath.set(filePath);
    this.editorLoading.set(true);

    try {
      const versions = await this.conflictService.getFileVersions(filePath);
      const regions = this.conflictService.parseConflictMarkers(versions.merged);
      const chunks = this.conflictService.regionsToChunks(regions);
      this.currentChunks.set(chunks);
      this.currentConflictIndex.set(0);
    } catch (e: unknown) {
      this.toastService.error(e instanceof Error ? e.message : String(e));
      this.currentChunks.set([]);
    } finally {
      this.editorLoading.set(false);
    }
  }

  async acceptFileOurs(filePath: string): Promise<void> {
    try {
      await this.conflictService.acceptEntireFile(filePath, 'ours');
      this.toastService.success(`Accepted ours: ${filePath.split('/').pop()}`);
      this.markFileResolvedLocally(filePath);
      if (this.selectedFilePath() === filePath) {
        this.currentChunks.set([]);
        this.selectedFilePath.set('');
      }
    } catch (e: unknown) {
      this.toastService.error(e instanceof Error ? e.message : String(e));
    }
  }

  async acceptFileTheirs(filePath: string): Promise<void> {
    try {
      await this.conflictService.acceptEntireFile(filePath, 'theirs');
      this.toastService.success(`Accepted theirs: ${filePath.split('/').pop()}`);
      this.markFileResolvedLocally(filePath);
      if (this.selectedFilePath() === filePath) {
        this.currentChunks.set([]);
        this.selectedFilePath.set('');
      }
    } catch (e: unknown) {
      this.toastService.error(e instanceof Error ? e.message : String(e));
    }
  }

  onChunkResolved(event: { chunkId: number; resolution: ChunkResolution }): void {
    const updated = this.currentChunks().map(chunk =>
      chunk.id === event.chunkId ? { ...chunk, resolution: event.resolution } : chunk
    );
    this.currentChunks.set(updated);

    // Check if all conflict chunks resolved → auto-save
    if (this.conflictService.allChunksResolved(updated)) {
      this.saveAndMarkResolved(updated);
    }
  }

  onCenterEdited(event: { chunkId: number; content: string }): void {
    const updated = this.currentChunks().map(chunk =>
      chunk.id === event.chunkId
        ? { ...chunk, resolution: 'manual' as ChunkResolution, manualContent: event.content }
        : chunk
    );
    this.currentChunks.set(updated);
  }

  async applyAllNonConflicting(): Promise<void> {
    // For all context chunks - they're already "resolved" by nature
    // For conflict chunks that have only one side with content, auto-accept
    const updated = this.currentChunks().map(chunk => {
      if (chunk.type !== 'conflict' || chunk.resolution !== 'unresolved') return chunk;
      if (chunk.oursLines.length === 0 && chunk.theirsLines.length > 0) {
        return { ...chunk, resolution: 'accept-theirs' as ChunkResolution };
      }
      if (chunk.theirsLines.length === 0 && chunk.oursLines.length > 0) {
        return { ...chunk, resolution: 'accept-ours' as ChunkResolution };
      }
      return chunk;
    });
    this.currentChunks.set(updated);

    if (this.conflictService.allChunksResolved(updated)) {
      await this.saveAndMarkResolved(updated);
    }
  }

  navigatePrevConflict(): void {
    const conflicts = this.currentChunks()
      .filter(c => c.type === 'conflict');
    if (conflicts.length === 0) return;
    let idx = this.currentConflictIndex() - 1;
    if (idx < 0) idx = conflicts.length - 1;
    this.currentConflictIndex.set(idx);
  }

  navigateNextConflict(): void {
    const conflicts = this.currentChunks()
      .filter(c => c.type === 'conflict');
    if (conflicts.length === 0) return;
    let idx = this.currentConflictIndex() + 1;
    if (idx >= conflicts.length) idx = 0;
    this.currentConflictIndex.set(idx);
  }

  async onAbort(): Promise<void> {
    try {
      const state = this.mergeState();
      if (state) {
        await this.conflictService.abortOperation(state.operation);
      }
      this.toastService.info('Operation aborted');
      this.repoService.notifyBranchChanged();
      this.router.navigate(['/changes']);
    } catch (e: unknown) {
      this.toastService.error(e instanceof Error ? e.message : String(e));
    }
  }

  async onContinue(): Promise<void> {
    try {
      const state = this.mergeState();
      if (state) {
        await this.conflictService.continueOperation(state.operation);
      }
      this.repoService.notifyBranchChanged();
      this.router.navigate(['/changes']);
    } catch (e: unknown) {
      this.toastService.error(e instanceof Error ? e.message : String(e));
    }
  }

  private async saveAndMarkResolved(chunks: MergeChunk[]): Promise<void> {
    const filePath = this.selectedFilePath();
    if (!filePath) return;

    try {
      const content = this.conflictService.buildResolvedContent(chunks);
      await this.conflictService.writeResolvedFile(filePath, content);
      await this.conflictService.markFileResolved(filePath);
      this.toastService.success(`Conflict resolved: ${filePath.split('/').pop()}`);
      this.markFileResolvedLocally(filePath);
    } catch (e: unknown) {
      this.toastService.error(e instanceof Error ? e.message : String(e));
    }
  }

  private markFileResolvedLocally(filePath: string): void {
    const updated = this.conflictedFiles().map(f =>
      f.path === filePath ? { ...f, resolved: true } : f
    );
    this.conflictedFiles.set(updated);
  }
}
