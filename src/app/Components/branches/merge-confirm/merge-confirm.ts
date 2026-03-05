import { Component, input, output, signal } from '@angular/core';
import { SvgIconComponent } from '../../shared/svg-icon/svg-icon';

@Component({
  selector: 'app-merge-confirm',
  imports: [SvgIconComponent],
  template: `
    <div class="p-8">
      <h2 class="text-lg font-semibold text-text-primary mb-2">Merge Branch</h2>

      <p class="text-sm text-text-secondary mb-4">
        Merge <span class="font-medium text-text-primary">{{ sourceBranch() }}</span>
        into <span class="font-medium text-text-primary">{{ targetBranch() }}</span>
      </p>

      @if (!mergeResult()) {
        <div class="px-3 py-2 mb-4 rounded-md bg-amber-500/10 border border-amber-500/20 text-xs text-amber-400 shadow-[0_0_8px_rgba(245,158,11,0.1)]">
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
              <app-svg-icon name="spinner" class="w-4 h-4 animate-spin" />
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
  conflictDetected = output<void>();

  merging = signal(false);
  mergeResult = signal('');
  mergeError = signal(false);

  async doMerge(): Promise<void> {
    this.merging.set(true);
    try {
      const result = await window.api.gitMerge(this.sourceBranch());
      if (result.hasConflicts) {
        this.conflictDetected.emit();
        return;
      }
      this.mergeResult.set(result.message || 'Merge completed successfully.');
      this.mergeError.set(!result.success);
    } catch (e: unknown) {
      this.mergeResult.set(e instanceof Error ? e.message : String(e));
      this.mergeError.set(true);
    } finally {
      this.merging.set(false);
    }
  }
}
