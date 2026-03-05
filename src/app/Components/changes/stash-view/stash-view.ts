import { Component, OnInit, computed, inject, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { GitCommitCommandsService, StashEntry } from '../../../Services/git-commit-commands.service';
import { DiffLineData, DiffViewerComponent } from '../../shared/diff-viewer';
import { SvgIconComponent } from '../../shared/svg-icon/svg-icon';
import { ToastService } from '../../../Services/toast.service';

interface StashFile {
  status: string;
  path: string;
  name: string;
}

@Component({
  selector: 'app-stash-view',
  imports: [SvgIconComponent, DiffViewerComponent, FormsModule],
  template: `
    <div class="flex h-full overflow-hidden">

      <!-- Panel 1: Stash list -->
      <div class="flex flex-col w-64 min-w-[200px] border-r border-border bg-bg-secondary overflow-hidden shrink-0">

        <!-- Header -->
        <div class="flex items-center justify-between px-4 py-3 border-b border-border shrink-0">
          <div class="flex items-center gap-2">
            <span class="text-xs font-semibold uppercase tracking-wider text-text-secondary">Stashes</span>
            <span class="text-xs bg-bg-hover text-text-secondary px-1.5 py-0.5 rounded-full">{{ stashes().length }}</span>
          </div>
        </div>

        <!-- Stash title input + button -->
        <div class="flex flex-col gap-2 px-4 py-3 border-b border-border shrink-0">
          <input
            type="text"
            [ngModel]="stashMessage()"
            (ngModelChange)="stashMessage.set($event)"
            placeholder="Stash title (optional)"
            class="w-full bg-bg-secondary border border-border rounded-md px-2.5 py-1.5 text-xs text-text-primary placeholder:text-text-secondary neon-focus transition-all" />
          <button
            class="flex items-center justify-center gap-1.5 w-full text-xs text-accent hover:opacity-80 transition-opacity px-2 py-1.5 rounded hover:bg-bg-hover disabled:opacity-40 border border-accent/30"
            (click)="createStash()"
            [disabled]="actionLoading()">
            @if (stashLoading()) {
              <app-svg-icon name="spinner" class="w-3 h-3 animate-spin" />
            } @else {
              <app-svg-icon name="plus" class="w-3 h-3" />
            }
            Stash Changes
          </button>
        </div>

        <!-- Search -->
        <div class="px-4 pt-3 pb-3 shrink-0">
          <div class="relative">
            <app-svg-icon name="search" class="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-text-secondary" />
            <input
              type="text"
              [ngModel]="searchQuery()"
              (ngModelChange)="searchQuery.set($event)"
              placeholder="Search stashes..."
              class="w-full bg-bg-secondary border border-border rounded-md pl-8 pr-3 py-1.5 text-xs text-text-primary placeholder:text-text-secondary neon-focus transition-all" />
          </div>
        </div>

        <!-- Stash list body -->
        @if (loading()) {
          <div class="flex items-center justify-center py-10">
            <app-svg-icon name="spinner" class="w-5 h-5 animate-spin text-accent" />
          </div>
        } @else if (stashes().length === 0) {
          <div class="flex flex-col items-center justify-center flex-1 gap-2 text-text-secondary">
            <span class="text-xs">No stashes</span>
          </div>
        } @else {
          <div class="flex-1 overflow-auto py-1">
            @if (filteredStashes().length === 0 && searchQuery()) {
              <div class="text-center py-4 text-text-secondary text-xs">No stashes match "{{ searchQuery() }}"</div>
            }
            @for (stash of filteredStashes(); track stash.ref) {
              <div
                class="flex flex-col px-4 py-3.5 cursor-pointer transition-all border-l-2"
                [class.border-accent]="selectedStash()?.ref === stash.ref"
                [class.shadow-[-2px_0_8px_rgba(168,85,247,0.3)]]="selectedStash()?.ref === stash.ref"
                [class.border-transparent]="selectedStash()?.ref !== stash.ref"
                [class.bg-bg-hover]="selectedStash()?.ref === stash.ref"
                [class.hover:bg-bg-hover]="selectedStash()?.ref !== stash.ref"
                [title]="stash.message"
                (click)="selectStash(stash)">

                <!-- Ref + date -->
                <div class="flex items-center gap-1.5 mb-0.5">
                  <span class="text-xs font-mono text-accent shrink-0">{{ stash.ref }}</span>
                  <span class="text-xs text-text-secondary/50 ml-auto shrink-0">{{ formatDate(stash.date) }}</span>
                </div>

                <!-- Title (primary) -->
                <p class="text-xs text-text-primary leading-snug truncate">
                  {{ parseStashMessage(stash.message).title }}
                </p>

                <!-- Branch context (secondary) -->
                @if (parseStashMessage(stash.message).context) {
                  <p class="text-xs text-text-secondary/60 leading-snug truncate mt-0.5">
                    {{ parseStashMessage(stash.message).context }}
                  </p>
                }

                <!-- Actions (always visible) -->
                <div class="flex items-center gap-1 mt-1.5">
                  @if (stash.index === 0) {
                    <button
                      class="text-xs px-2 py-0.5 rounded border border-border text-text-secondary hover:text-text-primary hover:bg-bg-hover hover:shadow-[0_0_6px_rgba(168,85,247,0.15)] transition-all disabled:opacity-40"
                      (click)="pop(); $event.stopPropagation()"
                      [disabled]="actionLoading()"
                      title="Apply and remove stash@{0}">
                      Pop
                    </button>
                  }
                  <button
                    class="text-xs px-2 py-0.5 rounded border border-border text-text-secondary hover:text-text-primary hover:bg-bg-hover hover:shadow-[0_0_6px_rgba(168,85,247,0.15)] transition-all disabled:opacity-40"
                    (click)="apply(stash.ref); $event.stopPropagation()"
                    [disabled]="actionLoading()"
                    title="Apply stash (keep it)">
                    Apply
                  </button>
                  <button
                    class="text-xs px-1.5 py-0.5 rounded border border-red-500/30 text-red-400 hover:bg-red-500/10 hover:shadow-[0_0_6px_rgba(239,68,68,0.15)] transition-all disabled:opacity-40 ml-auto"
                    (click)="drop(stash.ref); $event.stopPropagation()"
                    [disabled]="actionLoading()"
                    title="Delete stash">
                    <app-svg-icon name="trash" class="w-3 h-3" />
                  </button>
                </div>
              </div>
            }
          </div>
        }
      </div>

      @if (selectedStash()) {
        <!-- Panel 2: Files -->
        <div class="flex flex-col w-56 min-w-[160px] border-r border-border bg-bg-secondary overflow-hidden shrink-0">
          <div class="px-4 py-3 border-b border-border shrink-0">
            <div class="flex items-center justify-between">
              <span class="text-xs font-semibold uppercase tracking-wider text-text-secondary">Files</span>
              @if (!filesLoading()) {
                <span class="text-xs text-text-secondary/60 bg-bg-tertiary px-1.5 py-0.5 rounded">
                  {{ stashFiles().length }}
                </span>
              }
            </div>
          </div>

          <div class="flex-1 overflow-auto">
            @if (filesLoading()) {
              <div class="flex items-center justify-center py-10">
                <app-svg-icon name="spinner" class="w-4 h-4 animate-spin text-accent" />
              </div>
            } @else if (stashFiles().length === 0) {
              <div class="flex items-center justify-center py-8">
                <p class="text-xs text-text-secondary">No files changed</p>
              </div>
            } @else {
              <div class="py-1">
                @for (file of stashFiles(); track file.path) {
                  <button
                    class="w-full flex items-center gap-2 px-3 py-2 text-left transition-colors"
                    [class.bg-bg-hover]="selectedFile()?.path === file.path"
                    (click)="selectFile(file)">
                    <!-- Status badge -->
                    <span
                      class="text-xs font-bold font-mono w-4 shrink-0 text-center"
                      [class.text-green-400]="file.status === 'A'"
                      [class.text-red-400]="file.status === 'D'"
                      [class.text-yellow-400]="file.status === 'M'"
                      [class.text-blue-400]="file.status === 'R'"
                      [class.text-text-secondary]="file.status !== 'A' && file.status !== 'D' && file.status !== 'M' && file.status !== 'R'">
                      {{ file.status }}
                    </span>
                    <!-- File icon -->
                    <app-svg-icon name="file-document" class="w-3.5 h-3.5 text-text-secondary/50 shrink-0" />
                    <!-- Name + dir -->
                    <div class="flex-1 min-w-0">
                      <p class="text-xs text-text-primary truncate leading-snug">{{ file.name }}</p>
                      @if (fileDir(file.path)) {
                        <p class="text-xs text-text-secondary/50 truncate leading-snug">{{ fileDir(file.path) }}</p>
                      }
                    </div>
                  </button>
                }
              </div>
            }
          </div>
        </div>

        <!-- Panel 3: Diff viewer -->
        <div class="flex-1 overflow-hidden">
          @if (diffLoading()) {
            <div class="flex items-center justify-center h-full">
              <app-svg-icon name="spinner" class="w-5 h-5 animate-spin text-accent" />
            </div>
          } @else {
            <app-diff-viewer
              [fileName]="selectedFile()?.name ?? ''"
              [filePath]="selectedFile()?.path ?? ''"
              [lines]="diffLines()"
              [emptyMessage]="'Select a file to view its diff'" />
          }
        </div>
      } @else {
        <!-- Empty state: no stash selected -->
        <div class="flex-1 flex items-center justify-center">
          <div class="text-center">
            <app-svg-icon name="code-brackets" class="w-10 h-10 mx-auto text-text-secondary/20 mb-3" />
            <p class="text-xs text-text-secondary">Select a stash to inspect its files</p>
          </div>
        </div>
      }

    </div>
  `,
})
export class StashViewComponent implements OnInit {
  stashApplied = output<void>();

  stashes = signal<StashEntry[]>([]);
  stashMessage = signal('');
  searchQuery = signal('');
  filteredStashes = computed(() =>
    this.gitService.filterStashes(this.stashes(), this.searchQuery())
  );
  loading = signal(false);
  stashLoading = signal(false);
  actionLoading = signal(false);

  selectedStash = signal<StashEntry | null>(null);
  stashFiles = signal<StashFile[]>([]);
  filesLoading = signal(false);
  selectedFile = signal<StashFile | null>(null);
  diffLines = signal<DiffLineData[]>([]);
  diffLoading = signal(false);

  private gitService = inject(GitCommitCommandsService);
  private toastService = inject(ToastService);

  async ngOnInit(): Promise<void> {
    await this.loadStashes();
  }

  async loadStashes(): Promise<void> {
    this.loading.set(true);
    try {
      this.stashes.set(await this.gitService.stashList());
    } catch (e: unknown) {
      this.toastService.error(e instanceof Error ? e.message : String(e));
    } finally {
      this.loading.set(false);
    }
  }

  async selectStash(stash: StashEntry): Promise<void> {
    if (this.selectedStash()?.ref === stash.ref) return;
    this.selectedStash.set(stash);
    this.selectedFile.set(null);
    this.diffLines.set([]);
    this.stashFiles.set([]);
    this.filesLoading.set(true);
    try {
      this.stashFiles.set(await this.gitService.stashShowFiles(stash.ref));
    } catch (e: unknown) {
      this.toastService.error(e instanceof Error ? e.message : String(e));
    } finally {
      this.filesLoading.set(false);
    }
  }

  async selectFile(file: StashFile): Promise<void> {
    this.selectedFile.set(file);
    this.diffLines.set([]);
    this.diffLoading.set(true);
    try {
      const lines = await this.gitService.stashFileDiff(this.selectedStash()!.ref, file.path);
      this.diffLines.set(lines);
    } catch (e: unknown) {
      this.toastService.error(e instanceof Error ? e.message : String(e));
    } finally {
      this.diffLoading.set(false);
    }
  }

  async createStash(): Promise<void> {
    this.stashLoading.set(true);
    try {
      await this.gitService.stash(this.stashMessage());
      this.stashMessage.set('');
      this.toastService.success('Stash created');
      await this.loadStashes();
      this.stashApplied.emit();
    } catch (e: unknown) {
      this.toastService.error(e instanceof Error ? e.message : String(e));
    } finally {
      this.stashLoading.set(false);
    }
  }

  async pop(): Promise<void> {
    this.actionLoading.set(true);
    try {
      await this.gitService.stashPop();
      this.selectedStash.set(null);
      this.stashFiles.set([]);
      this.selectedFile.set(null);
      this.diffLines.set([]);
      this.toastService.success('Stash popped');
      await this.loadStashes();
      this.stashApplied.emit();
    } catch (e: unknown) {
      this.toastService.error(e instanceof Error ? e.message : String(e));
    } finally {
      this.actionLoading.set(false);
    }
  }

  async apply(ref: string): Promise<void> {
    this.actionLoading.set(true);
    try {
      await this.gitService.stashApply(ref);
      this.toastService.success('Stash applied');
      this.stashApplied.emit();
    } catch (e: unknown) {
      this.toastService.error(e instanceof Error ? e.message : String(e));
    } finally {
      this.actionLoading.set(false);
    }
  }

  async drop(ref: string): Promise<void> {
    this.actionLoading.set(true);
    try {
      await this.gitService.stashDrop(ref);
      if (this.selectedStash()?.ref === ref) {
        this.selectedStash.set(null);
        this.stashFiles.set([]);
        this.selectedFile.set(null);
        this.diffLines.set([]);
      }
      this.toastService.success('Stash dropped');
      await this.loadStashes();
    } catch (e: unknown) {
      this.toastService.error(e instanceof Error ? e.message : String(e));
    } finally {
      this.actionLoading.set(false);
    }
  }

  parseStashMessage(message: string): { title: string; context: string } {
    const match = message.match(/^((?:WIP )?[Oo]n [^:]+):\s*(.+)$/);
    if (match) {
      return { title: match[2].trim(), context: match[1].trim() };
    }
    return { title: message, context: '' };
  }

  fileDir(filePath: string): string {
    const parts = filePath.split('/');
    if (parts.length <= 1) return '';
    return parts.slice(0, -1).join('/');
  }

  formatDate(dateStr: string): string {
    if (!dateStr) return '';
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return dateStr;
    return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
  }
}
