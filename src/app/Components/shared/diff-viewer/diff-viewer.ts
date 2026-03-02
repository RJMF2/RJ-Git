import { Component, input } from '@angular/core';
import { DiffHeaderComponent } from './diff-header/diff-header';
import { DiffLineComponent, DiffLineData } from './diff-line/diff-line';

@Component({
  selector: 'app-diff-viewer',
  imports: [DiffHeaderComponent, DiffLineComponent],
  host: { class: 'block h-full' },
  template: `
    <div class="flex flex-col h-full bg-bg-primary rounded-lg border border-border overflow-hidden">
      @if (fileName()) {
        <app-diff-header [fileName]="fileName()" [filePath]="filePath()" />
        <div class="flex-1 overflow-auto">
          @if (lines().length > 0) {
            @for (line of lines(); track $index) {
              <app-diff-line [line]="line" />
            }
          } @else {
            <div class="flex items-center justify-center h-full text-sm text-text-secondary">
              No changes to display
            </div>
          }
        </div>
      } @else {
        <div class="flex flex-col items-center justify-center h-full gap-2 text-text-secondary">
          <svg class="w-10 h-10 opacity-30" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="1">
            <path stroke-linecap="round" stroke-linejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 0 0-3.375-3.375h-1.5A1.125 1.125 0 0 1 13.5 7.125v-1.5a3.375 3.375 0 0 0-3.375-3.375H8.25m0 12.75h7.5m-7.5 3H12M10.5 2.25H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 0 0-9-9Z" />
          </svg>
          <span class="text-sm">{{ emptyMessage() }}</span>
        </div>
      }
    </div>
  `,
})
export class DiffViewerComponent {
  fileName = input('');
  filePath = input('');
  lines = input<DiffLineData[]>([]);
  emptyMessage = input('Select a file to view its diff');
}
