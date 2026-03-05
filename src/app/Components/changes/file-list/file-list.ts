import { Component, input, output } from '@angular/core';
import { FileItemComponent, FileEntry } from '../file-item/file-item';

@Component({
  selector: 'app-file-list',
  imports: [FileItemComponent],
  template: `
    <div class="flex flex-col">
      <!-- Section header -->
      <div class="flex items-center justify-between px-4 py-3.5">
        <div class="flex items-center gap-2">
          <span class="text-xs font-semibold uppercase tracking-wider text-text-secondary">{{ title() }}</span>
          <span class="text-xs bg-bg-hover text-text-secondary px-1.5 py-0.5 rounded-full shadow-[0_0_4px_rgba(168,85,247,0.15)]">{{ files().length }}</span>
        </div>
        @if (showActions()) {
          <div class="flex items-center gap-1">
            <button
              class="text-xs text-text-secondary hover:text-text-primary transition-colors px-1.5 py-0.5 rounded hover:bg-bg-hover"
              (click)="stageAll.emit()">
              {{ actionLabel() }}
            </button>
          </div>
        }
      </div>

      <!-- File items -->
      <div class="flex flex-col gap-1 px-2">
        @for (file of files(); track file.path) {
          <app-file-item
            [file]="file"
            [selected]="selectedFile() === file.path"
            (fileClick)="fileSelect.emit(file.path)"
            (checkToggle)="checkToggle.emit(file.path)" />
        }
      </div>
    </div>
  `,
})
export class FileListComponent {
  title = input.required<string>();
  files = input.required<FileEntry[]>();
  selectedFile = input('');
  showActions = input(true);
  actionLabel = input('Stage All');
  stageAll = output<void>();
  fileSelect = output<string>();
  checkToggle = output<string>();
}
