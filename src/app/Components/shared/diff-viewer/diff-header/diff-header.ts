import { Component, input } from '@angular/core';

@Component({
  selector: 'app-diff-header',
  template: `
    <div class="flex items-center justify-between px-4 py-2.5 border-b border-border bg-bg-secondary">
      <div class="flex items-center gap-2">
        <svg class="w-4 h-4 text-text-secondary" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="1.5">
          <path stroke-linecap="round" stroke-linejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 0 0-3.375-3.375h-1.5A1.125 1.125 0 0 1 13.5 7.125v-1.5a3.375 3.375 0 0 0-3.375-3.375H8.25m0 12.75h7.5m-7.5 3H12M10.5 2.25H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 0 0-9-9Z" />
        </svg>
        <span class="text-sm font-medium text-text-primary">{{ fileName() }}</span>
        <span class="text-xs text-text-secondary">{{ filePath() }}</span>
      </div>
      <div class="flex items-center gap-2">
        <div class="flex items-center bg-bg-tertiary rounded-md border border-border text-xs">
          <button class="px-2.5 py-1 rounded-l-md text-text-primary bg-bg-hover">Unified</button>
          <button class="px-2.5 py-1 rounded-r-md text-text-secondary hover:text-text-primary transition-colors">Split</button>
        </div>
      </div>
    </div>
  `,
})
export class DiffHeaderComponent {
  fileName = input.required<string>();
  filePath = input('');
}
