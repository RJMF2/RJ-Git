import { Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-commit-message',
  imports: [FormsModule],
  template: `
    <div class="flex flex-col gap-2 p-3 border-t border-border">
      <div class="flex items-center justify-between">
        <span class="text-xs font-semibold uppercase tracking-wider text-text-secondary">Commit Message</span>
        <span class="text-xs text-text-secondary">{{ message().length }}/72</span>
      </div>
      <textarea
        [(ngModel)]="message"
        placeholder="Write a commit message..."
        rows="3"
        class="w-full bg-bg-tertiary border border-border rounded-md px-3 py-2 text-sm text-text-primary placeholder-text-secondary resize-none focus:outline-none focus:border-accent transition-colors"></textarea>
      <button
        [disabled]="!message()"
        class="w-full py-2 rounded-md text-sm font-medium text-white accent-gradient hover:opacity-90 transition-opacity disabled:opacity-40 disabled:cursor-not-allowed">
        Commit Changes
      </button>
    </div>
  `,
})
export class CommitMessageComponent {
  message = signal('');
}
