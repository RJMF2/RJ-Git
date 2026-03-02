import { Component, input } from '@angular/core';
import { DiffHeaderComponent } from '../diff-header/diff-header';
import { DiffLineComponent, DiffLineData } from '../diff-line/diff-line';

@Component({
  selector: 'app-diff-viewer',
  imports: [DiffHeaderComponent, DiffLineComponent],
  template: `
    <div class="flex flex-col h-full bg-bg-primary rounded-lg border border-border overflow-hidden">
      <app-diff-header [fileName]="fileName()" [filePath]="filePath()" />
      <div class="flex-1 overflow-auto">
        @for (line of lines(); track $index) {
          <app-diff-line [line]="line" />
        }
      </div>
    </div>
  `,
})
export class DiffViewerComponent {
  fileName = input('auth.ts');
  filePath = input('src/');
  lines = input<DiffLineData[]>([]);
}
