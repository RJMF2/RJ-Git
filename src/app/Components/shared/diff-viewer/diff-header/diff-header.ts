import { Component, input, output } from '@angular/core';
import { SvgIconComponent } from '../../svg-icon/svg-icon';

@Component({
  selector: 'app-diff-header',
  imports: [SvgIconComponent],
  template: `
    <div class="flex items-center justify-between px-4 py-3 border-b border-border bg-bg-secondary">
      <div class="flex items-center gap-2">
        <app-svg-icon name="file-document" class="w-4 h-4 text-text-secondary" />
        <span class="text-sm font-medium text-text-primary">{{ fileName() }}</span>
        <span class="text-xs text-text-secondary">{{ filePath() }}</span>
      </div>
      <div class="flex items-center gap-2">
        <div class="flex items-center bg-bg-tertiary rounded-md border border-border text-xs">
          <button
            class="px-2.5 py-1 rounded-l-md transition-colors"
            [class]="viewMode() === 'unified' ? 'text-text-primary bg-bg-hover shadow-[0_0_6px_rgba(168,85,247,0.15)]' : 'text-text-secondary hover:text-text-primary'"
            (click)="viewModeChange.emit('unified')">Unified</button>
          <button
            class="px-2.5 py-1 rounded-r-md transition-colors"
            [class]="viewMode() === 'split' ? 'text-text-primary bg-bg-hover shadow-[0_0_6px_rgba(168,85,247,0.15)]' : 'text-text-secondary hover:text-text-primary'"
            (click)="viewModeChange.emit('split')">Split</button>
        </div>
      </div>
    </div>
  `,
})
export class DiffHeaderComponent {
  fileName = input.required<string>();
  filePath = input('');
  viewMode = input<'unified' | 'split'>('unified');
  viewModeChange = output<'unified' | 'split'>();
}
