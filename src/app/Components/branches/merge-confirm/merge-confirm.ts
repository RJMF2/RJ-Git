import { Component, input, output, signal } from '@angular/core';

@Component({
  selector: 'app-merge-confirm',
  template: `
    <div class="p-6">
      <h2 class="text-lg font-semibold text-text-primary mb-2">Merge Branch</h2>

      <p class="text-sm text-text-secondary mb-4">
        Merge <span class="font-medium text-text-primary">{{ sourceBranch() }}</span>
        into <span class="font-medium text-text-primary">{{ targetBranch() }}</span>
      </p>

      @if (!mergeResult()) {
        <div class="px-3 py-2 mb-4 rounded-md bg-amber-500/10 border border-amber-500/20 text-xs text-amber-400">
          This may cause merge conflicts that you will need to resolve manually.
        </div>

        <div class="flex items-center gap-2">
          <button
            (click)="cancelled.emit()"
            class="flex-1 px-4 py-2.5 rounded-md text-sm font-medium text-text-primary bg-bg-tertiary border border-border hover:bg-bg-hover transition-colors">
            Cancel
          </button>
          <button
            (click)="doMerge()"
            [disabled]="merging()"
            class="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 rounded-md text-sm font-medium text-white accent-gradient hover:opacity-90 transition-opacity disabled:opacity-50">
            @if (merging()) {
              <svg class="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
                <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"></path>
              </svg>
            }
            Merge
          </button>
        </div>
      } @else {
        @if (mergeError()) {
          <div class="px-3 py-2 rounded-md bg-red-500/10 border border-red-500/20 text-xs text-red-400 whitespace-pre-wrap">
            {{ mergeResult() }}
          </div>
        } @else {
          <div class="px-3 py-2 rounded-md bg-green-500/10 border border-green-500/20 text-xs text-green-400 whitespace-pre-wrap">
            {{ mergeResult() }}
          </div>
        }

        <button
          (click)="confirmed.emit()"
          class="mt-4 w-full px-4 py-2.5 rounded-md text-sm font-medium text-text-primary bg-bg-tertiary border border-border hover:bg-bg-hover transition-colors">
          Done
        </button>
      }
    </div>
  `,
})
export class MergeConfirmComponent {
  sourceBranch = input.required<string>();
  targetBranch = input.required<string>();
  confirmed = output<void>();
  cancelled = output<void>();

  merging = signal(false);
  mergeResult = signal('');
  mergeError = signal(false);

  async doMerge(): Promise<void> {
    this.merging.set(true);
    try {
      const result = await window.api.gitMerge(this.sourceBranch());
      this.mergeResult.set(result || 'Merge completed successfully.');
      this.mergeError.set(false);
    } catch (e: unknown) {
      this.mergeResult.set(e instanceof Error ? e.message : String(e));
      this.mergeError.set(true);
    } finally {
      this.merging.set(false);
    }
  }
}
