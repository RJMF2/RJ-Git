import { Component, input, output, computed } from '@angular/core';
import { ConflictOperation } from '../../../Models/conflict.models';

@Component({
  selector: 'app-conflict-toolbar',
  styles: [`
    @keyframes pulse-glow {
      0%, 100% { box-shadow: 0 0 4px rgba(245, 158, 11, 0.3); }
      50% { box-shadow: 0 0 12px rgba(245, 158, 11, 0.6); }
    }
    .conflict-badge {
      animation: pulse-glow 2s ease-in-out infinite;
    }
    .nav-btn {
      transition: all 0.12s ease;
    }
    .nav-btn:hover:not(:disabled) {
      transform: scale(1.05);
    }
    .nav-btn:disabled {
      opacity: 0.3;
      cursor: not-allowed;
    }
  `],
  template: `
    <div class="flex items-center gap-3 px-4 py-2.5 bg-bg-secondary border-b border-border shrink-0">
      <!-- Operation badge -->
      <div class="conflict-badge flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-amber-500/15 border border-amber-500/30">
        <div class="w-2 h-2 rounded-full bg-amber-400"></div>
        <span class="text-xs font-bold uppercase tracking-wider text-amber-400">
          {{ operationLabel() }} Conflict
        </span>
      </div>

      <!-- Branch info -->
      <div class="flex items-center gap-1 text-xs text-text-secondary">
        <span class="font-mono text-text-primary">{{ sourceBranch() }}</span>
        <svg class="w-3.5 h-3.5 text-text-secondary/50" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <path d="M5 12h14M12 5l7 7-7 7" />
        </svg>
        <span class="font-mono text-text-primary">{{ targetBranch() }}</span>
      </div>

      <!-- Conflict count -->
      <div class="flex items-center gap-1.5 text-xs">
        <span class="text-amber-400 font-semibold">{{ unresolvedCount() }}</span>
        <span class="text-text-secondary">conflicts remaining</span>
      </div>

      <!-- Spacer -->
      <div class="flex-1"></div>

      <!-- Prev/Next conflict navigation -->
      <div class="flex items-center gap-1">
        <button
          class="nav-btn flex items-center gap-1 px-2 py-1 rounded text-xs font-medium bg-bg-tertiary border border-border text-text-secondary hover:text-text-primary hover:border-accent/30"
          [disabled]="totalConflicts() === 0"
          (click)="prevConflict.emit()"
          title="Previous conflict"
        >
          <svg class="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
            <path d="M15 19l-7-7 7-7" />
          </svg>
          Prev
        </button>
        <button
          class="nav-btn flex items-center gap-1 px-2 py-1 rounded text-xs font-medium bg-bg-tertiary border border-border text-text-secondary hover:text-text-primary hover:border-accent/30"
          [disabled]="totalConflicts() === 0"
          (click)="nextConflict.emit()"
          title="Next conflict"
        >
          Next
          <svg class="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
            <path d="M9 5l7 7-7 7" />
          </svg>
        </button>
      </div>

      <!-- Apply non-conflicting -->
      <button
        class="nav-btn px-2.5 py-1.5 rounded text-xs font-medium bg-bg-tertiary border border-border text-text-secondary hover:text-text-primary hover:border-accent/30"
        (click)="applyNonConflicting.emit()"
        title="Auto-apply all non-conflicting changes"
      >
        Apply Non-Conflicting
      </button>

      <!-- Abort -->
      <button
        class="nav-btn px-3 py-1.5 rounded text-xs font-medium bg-red-500/10 border border-red-500/20 text-red-400 hover:bg-red-500/20"
        (click)="abort.emit()"
      >
        Abort
      </button>

      <!-- Continue -->
      <button
        class="nav-btn px-3 py-1.5 rounded text-xs font-medium text-white accent-gradient disabled:opacity-40"
        [disabled]="!allResolved()"
        (click)="continueOp.emit()"
      >
        Continue
      </button>
    </div>
  `,
})
export class ConflictToolbarComponent {
  operation = input.required<ConflictOperation>();
  sourceBranch = input.required<string>();
  targetBranch = input.required<string>();
  totalConflicts = input(0);
  unresolvedCount = input(0);
  allResolved = input(false);

  prevConflict = output<void>();
  nextConflict = output<void>();
  applyNonConflicting = output<void>();
  abort = output<void>();
  continueOp = output<void>();

  operationLabel = computed(() => {
    switch (this.operation()) {
      case 'merge': return 'Merge';
      case 'rebase': return 'Rebase';
      case 'cherry-pick': return 'Cherry-Pick';
      case 'revert': return 'Revert';
    }
  });
}
