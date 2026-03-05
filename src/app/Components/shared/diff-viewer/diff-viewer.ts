import { Component, input } from '@angular/core';
import { DiffHeaderComponent } from './diff-header/diff-header';
import { DiffLineComponent, DiffLineData } from './diff-line/diff-line';
import { SvgIconComponent } from '../svg-icon/svg-icon';

@Component({
  selector: 'app-diff-viewer',
  imports: [DiffHeaderComponent, DiffLineComponent, SvgIconComponent],
  host: { class: 'block h-full' },
  template: `
    <div class="flex flex-col h-full bg-bg-primary rounded-lg border border-border overflow-hidden shadow-[0_0_12px_rgba(168,85,247,0.05)]">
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
          <app-svg-icon name="file-document" class="w-10 h-10 opacity-30 drop-shadow-[0_0_8px_rgba(168,85,247,0.2)]" />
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
