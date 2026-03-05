import { Component, input, output } from '@angular/core';
import { ConflictedFile } from '../../../Models/conflict.models';

@Component({
  selector: 'app-conflict-file-list',
  styles: [`
    .file-item {
      transition: background 0.1s ease;
    }
    .file-item:hover {
      background: var(--color-bg-hover);
    }
    .file-item.selected {
      background: rgba(168, 85, 247, 0.08);
      border-color: rgba(168, 85, 247, 0.3);
    }
    .file-action-btn {
      transition: all 0.12s ease;
    }
    .file-action-btn:hover {
      transform: scale(1.05);
    }
  `],
  template: `
    <div class="flex flex-col h-full overflow-hidden bg-bg-secondary">
      <!-- Header -->
      <div class="flex items-center justify-between px-4 py-3 border-b border-border shrink-0">
        <span class="text-xs font-semibold uppercase tracking-widest text-text-secondary/60">Conflicted Files</span>
        <span class="px-1.5 py-0.5 rounded text-[10px] font-bold bg-amber-500/15 text-amber-400">
          {{ files().length }}
        </span>
      </div>

      <!-- File list -->
      <div class="flex-1 overflow-auto py-1">
        @for (file of files(); track file.path) {
          <div
            class="file-item flex items-center gap-2 px-3 py-2.5 cursor-pointer border-l-2 border-transparent mx-1 rounded-r"
            [class.selected]="selectedPath() === file.path"
            [class.border-l-accent]="selectedPath() === file.path"
            (click)="fileSelect.emit(file.path)"
          >
            <!-- Status indicator -->
            <div class="w-2 h-2 rounded-full shrink-0"
              [class.bg-amber-400]="!file.resolved"
              [class.bg-green-400]="file.resolved"
            ></div>

            <!-- File info -->
            <div class="flex-1 min-w-0">
              <div class="text-xs font-medium truncate"
                [class.text-text-primary]="!file.resolved"
                [class.text-green-400]="file.resolved"
              >
                {{ file.name }}
                @if (file.resolved) {
                  <span class="ml-1 text-[10px]">&#10003;</span>
                }
              </div>
              <div class="text-[10px] text-text-secondary/50 truncate mt-0.5">{{ file.path }}</div>
            </div>

            <!-- Status badge -->
            <span class="text-[10px] font-mono px-1 py-0.5 rounded shrink-0"
              [class.bg-amber-500/15]="!file.resolved"
              [class.text-amber-400]="!file.resolved"
              [class.bg-green-500/15]="file.resolved"
              [class.text-green-400]="file.resolved"
            >
              {{ file.statusCode }}
            </span>
          </div>

          <!-- File actions row -->
          @if (!file.resolved) {
            <div class="flex items-center gap-1.5 px-4 pb-2">
              <button
                class="file-action-btn flex-1 px-2 py-1 rounded text-[10px] font-medium bg-blue-500/10 text-blue-400 border border-blue-500/20 hover:bg-blue-500/20"
                (click)="acceptOurs.emit(file.path); $event.stopPropagation()"
              >
                Accept Ours
              </button>
              <button
                class="file-action-btn flex-1 px-2 py-1 rounded text-[10px] font-medium bg-green-500/10 text-green-400 border border-green-500/20 hover:bg-green-500/20"
                (click)="acceptTheirs.emit(file.path); $event.stopPropagation()"
              >
                Accept Theirs
              </button>
              <button
                class="file-action-btn flex-1 px-2 py-1 rounded text-[10px] font-medium bg-accent/10 text-accent border border-accent/20 hover:bg-accent/20"
                (click)="fileSelect.emit(file.path); $event.stopPropagation()"
              >
                Merge
              </button>
            </div>
          }
        }

        @if (files().length === 0) {
          <div class="flex items-center justify-center h-32 text-sm text-text-secondary">
            No conflicted files
          </div>
        }
      </div>
    </div>
  `,
})
export class ConflictFileListComponent {
  files = input.required<ConflictedFile[]>();
  selectedPath = input<string>('');
  fileSelect = output<string>();
  acceptOurs = output<string>();
  acceptTheirs = output<string>();
}
