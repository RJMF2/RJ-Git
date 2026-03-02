import { Component } from '@angular/core';

@Component({
  selector: 'app-history-view',
  template: `
    <div class="flex items-center justify-center h-full">
      <div class="text-center">
        <svg class="w-16 h-16 mx-auto text-text-secondary/30 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="1">
          <path stroke-linecap="round" stroke-linejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z" />
        </svg>
        <h2 class="text-lg font-semibold text-text-primary mb-1">Commit History</h2>
        <p class="text-sm text-text-secondary">View the commit history of your repository</p>
      </div>
    </div>
  `,
})
export class HistoryViewComponent {}
