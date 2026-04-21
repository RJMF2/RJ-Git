import { Component, input, output } from '@angular/core';
import { SvgIconComponent } from '../../shared/svg-icon/svg-icon';

@Component({
  selector: 'app-commit-confirm',
  imports: [SvgIconComponent],
  styles: [`
    @keyframes scaleIn {
      from { opacity: 0; transform: scale(0.92) translateY(8px); }
      to { opacity: 1; transform: scale(1) translateY(0); }
    }
    .modal-enter {
      animation: scaleIn 0.2s cubic-bezier(0.34, 1.56, 0.64, 1) forwards;
    }
    .accent-glass {
      background: rgba(10, 12, 20, 0.85);
      border: 1px solid rgba(139, 92, 246, 0.2);
      box-shadow:
        0 0 30px rgba(139, 92, 246, 0.08),
        0 8px 32px rgba(0, 0, 0, 0.4),
        inset 0 1px 0 rgba(255, 255, 255, 0.04);
      backdrop-filter: blur(16px);
    }
    .icon-glow {
      box-shadow: 0 0 16px rgba(139, 92, 246, 0.35), 0 0 6px rgba(139, 92, 246, 0.2);
    }
    .neon-text-accent {
      text-shadow: 0 0 10px rgba(139, 92, 246, 0.5), 0 0 20px rgba(139, 92, 246, 0.2);
    }
  `],
  template: `
    <div
      class="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm"
      (click)="onBackdropClick($event)"
    >
      <div class="w-[420px] rounded-xl accent-glass shadow-xl p-8 modal-enter" (click)="$event.stopPropagation()">
        <!-- Header -->
        <div class="flex flex-col items-center gap-3 mb-6">
          <div class="w-11 h-11 rounded-full bg-violet-500/15 border border-violet-500/30 flex items-center justify-center shrink-0 icon-glow">
            <app-svg-icon name="alert-circle" class="w-5 h-5 text-violet-400" />
          </div>
          <h3 class="text-lg font-bold text-violet-400 neon-text-accent">Unstaged Changes Detected</h3>
        </div>

        <!-- Description -->
        <p class="text-xs text-text-secondary mb-5 text-center">
          You have
          <span class="font-mono font-medium text-text-primary">{{ unstagedCount() }}</span>
          unstaged file{{ unstagedCount() > 1 ? 's' : '' }}.
          How would you like to proceed?
        </p>

        <!-- Info box -->
        <div class="px-4 py-3 mb-6 rounded-lg bg-violet-500/10 border border-violet-500/20 text-xs text-violet-300 leading-relaxed">
          Staging all changes will include your unstaged modifications in this commit.
          Committing staged only will leave unstaged changes in the working directory.
        </div>

        <!-- Actions -->
        <div class="flex flex-col gap-2.5">
          <button
            (click)="stageAllAndCommit.emit()"
            class="w-full px-4 py-3 rounded-lg text-sm font-medium text-white accent-gradient hover:opacity-90 transition-all">
            Stage All & Commit
          </button>
          <button
            (click)="commitStagedOnly.emit()"
            class="w-full px-4 py-3 rounded-lg text-sm font-medium text-text-primary bg-bg-tertiary border border-border hover:bg-bg-hover transition-colors">
            Commit Staged Only
          </button>
          <button
            (click)="cancelled.emit()"
            class="w-full px-4 py-2.5 rounded-lg text-xs font-medium text-text-secondary hover:text-text-primary transition-colors">
            Cancel
          </button>
        </div>
      </div>
    </div>
  `,
})
export class CommitConfirmComponent {
  unstagedCount = input.required<number>();
  stagedCount = input.required<number>();

  stageAllAndCommit = output<void>();
  commitStagedOnly = output<void>();
  cancelled = output<void>();

  onBackdropClick(event: MouseEvent): void {
    if (event.target === event.currentTarget) {
      this.cancelled.emit();
    }
  }
}
