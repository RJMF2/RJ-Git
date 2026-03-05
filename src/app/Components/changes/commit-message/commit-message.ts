import { Component, inject, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { GitCommitCommandsService } from '../../../Services/git-commit-commands.service';
import { ToastService } from '../../../Services/toast.service';

@Component({
  selector: 'app-commit-message',
  imports: [FormsModule],
  template: `
    <div class="flex flex-col gap-3 p-4 border-t border-border">
      <div class="flex items-center justify-between">
        <span class="text-xs font-semibold uppercase tracking-wider text-text-secondary">Commit Message</span>
        <span class="text-xs" [class]="message().length > 72 ? 'text-red-400' : 'text-text-secondary'">
          {{ message().length }}/72
        </span>
      </div>
      <textarea
        [(ngModel)]="message"
        (keydown.control.enter)="doCommit()"
        placeholder="Write a commit message..."
        rows="3"
        class="w-full bg-bg-tertiary border border-border rounded-md px-3 py-2 text-sm text-text-primary placeholder-text-secondary resize-none neon-focus transition-all"></textarea>
      <button
        [disabled]="!message().trim() || committing()"
        (click)="doCommit()"
        class="w-full py-2.5 rounded-md text-sm font-medium text-white accent-gradient hover:opacity-90 transition-all disabled:opacity-40 disabled:cursor-not-allowed disabled:shadow-none">
        {{ committing() ? 'Committing...' : 'Commit Changes' }}
      </button>
    </div>
  `,
})
export class CommitMessageComponent {
  commitDone = output<void>();

  message = signal('');
  committing = signal(false);

  private gitService = inject(GitCommitCommandsService);
  private toastService = inject(ToastService);

  async doCommit(): Promise<void> {
    const msg = this.message().trim();
    if (!msg) return;

    this.committing.set(true);
    try {
      await this.gitService.commit(msg);
      this.message.set('');
      this.toastService.success('Committed successfully');
      this.commitDone.emit();
    } catch (e: unknown) {
      this.toastService.error(e instanceof Error ? e.message : String(e));
    } finally {
      this.committing.set(false);
    }
  }
}
