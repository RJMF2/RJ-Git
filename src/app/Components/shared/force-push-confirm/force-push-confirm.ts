import { Component, inject, input, output, signal } from '@angular/core';
import { SvgIconComponent } from '../svg-icon/svg-icon';
import { GitBranchCommandsService } from '../../../Services/git-branch-commands.service';
import { ToastService } from '../../../Services/toast.service';

@Component({
  selector: 'app-force-push-confirm',
  imports: [SvgIconComponent],
  styles: [`
    @keyframes scaleIn {
      from { opacity: 0; transform: scale(0.92) translateY(8px); }
      to { opacity: 1; transform: scale(1) translateY(0); }
    }
    .modal-enter {
      animation: scaleIn 0.2s cubic-bezier(0.34, 1.56, 0.64, 1) forwards;
    }
    .red-glass {
      background: rgba(20, 10, 12, 0.85);
      border: 1px solid rgba(239, 68, 68, 0.2);
      box-shadow:
        0 0 30px rgba(239, 68, 68, 0.08),
        0 8px 32px rgba(0, 0, 0, 0.4),
        inset 0 1px 0 rgba(255, 255, 255, 0.04);
      backdrop-filter: blur(16px);
    }
    .icon-glow {
      box-shadow: 0 0 16px rgba(239, 68, 68, 0.35), 0 0 6px rgba(239, 68, 68, 0.2);
    }
    .neon-text-red {
      text-shadow: 0 0 10px rgba(239, 68, 68, 0.5), 0 0 20px rgba(239, 68, 68, 0.2);
    }
    .warning-glow {
      box-shadow: 0 0 12px rgba(239, 68, 68, 0.08), inset 0 1px 0 rgba(255, 255, 255, 0.02);
    }
    .danger-btn {
      transition: all 0.2s ease;
    }
    .danger-btn:hover:not(:disabled) {
      box-shadow: 0 0 18px rgba(239, 68, 68, 0.4), 0 0 6px rgba(239, 68, 68, 0.2);
    }
  `],
  template: `
    <div
      class="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm"
      (click)="onBackdropClick($event)"
    >
      <div class="w-[420px] rounded-xl red-glass shadow-xl p-8 modal-enter" (click)="$event.stopPropagation()">
        <!-- Header (centered icon + title) -->
        <div class="flex flex-col items-center gap-3 mb-6">
          <div class="w-11 h-11 rounded-full bg-red-500/15 border border-red-500/30 flex items-center justify-center shrink-0 icon-glow">
            <app-svg-icon name="alert-triangle" class="w-5 h-5 text-red-400" />
          </div>
          <h3 class="text-lg font-bold text-red-400 neon-text-red">Force Push</h3>
        </div>

        <!-- Branch name -->
        <p class="text-xs text-text-secondary mb-5 text-center">
          Force pushing branch
          <span class="font-mono font-medium text-text-primary bg-bg-tertiary px-2 py-0.5 rounded">{{ branch() }}</span>
        </p>

        <!-- Warning box -->
        <div class="px-4 py-3 mb-6 rounded-lg bg-red-500/10 border border-red-500/20 text-xs text-red-300 leading-relaxed warning-glow">
          This will overwrite the remote history for this branch. Commits on the remote that are not in your local branch will be lost. This cannot be undone.
        </div>

        <!-- Actions -->
        <div class="flex items-center gap-3">
          <button
            (click)="cancelled.emit()"
            [disabled]="pushing()"
            class="flex-1 px-4 py-3 rounded-lg text-sm font-medium text-text-primary bg-bg-tertiary border border-border hover:bg-bg-hover transition-colors disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            (click)="doForcePush()"
            [disabled]="pushing()"
            class="danger-btn flex-1 flex items-center justify-center gap-2 px-4 py-3 rounded-lg text-sm font-medium text-white bg-red-600 hover:bg-red-500 disabled:opacity-50"
          >
            @if (pushing()) {
              <app-svg-icon name="spinner" class="w-4 h-4 animate-spin" />
            }
            Force Push
          </button>
        </div>
      </div>
    </div>
  `,
})
export class ForcePushConfirmComponent {
  branch = input.required<string>();
  confirmed = output<void>();
  cancelled = output<void>();

  pushing = signal(false);

  private branchService = inject(GitBranchCommandsService);
  private toastService = inject(ToastService);

  async doForcePush(): Promise<void> {
    this.pushing.set(true);
    try {
      const result = await this.branchService.forcePushBranch(this.branch());
      if (result.success) {
        this.toastService.success('Force push completed successfully');
        this.confirmed.emit();
      } else {
        this.toastService.error(result.message || 'Force push failed');
      }
    } catch (e: unknown) {
      this.toastService.error(e instanceof Error ? e.message : String(e));
    } finally {
      this.pushing.set(false);
    }
  }

  onBackdropClick(event: MouseEvent): void {
    if (event.target === event.currentTarget) {
      this.cancelled.emit();
    }
  }
}
