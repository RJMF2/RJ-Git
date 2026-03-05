import { Component, inject, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { GitBranchCommandsService } from '../../../Services/git-branch-commands.service';
import { SvgIconComponent } from '../../shared/svg-icon/svg-icon';
import { ToastService } from '../../../Services/toast.service';

@Component({
  selector: 'app-branch-create-form',
  imports: [FormsModule, SvgIconComponent],
  template: `
    <div class="px-4 py-3.5 border-b border-border">
      <div class="flex items-center gap-3">
        <input
          type="text"
          [(ngModel)]="branchName"
          (keydown.enter)="create()"
          placeholder="New branch name..."
          class="flex-1 px-3 py-2 rounded-md bg-bg-tertiary border border-border text-sm text-text-primary placeholder:text-text-secondary/50 neon-focus transition-all" />
        <button
          (click)="create()"
          [disabled]="creating()"
          class="px-4 py-2 rounded-md text-sm font-medium text-white accent-gradient hover:opacity-90 transition-opacity disabled:opacity-50">
          @if (creating()) {
            <app-svg-icon name="spinner" class="w-4 h-4 animate-spin" />
          } @else {
            Create
          }
        </button>
      </div>
      @if (error()) {
        <p class="mt-1.5 text-xs text-red-400">{{ error() }}</p>
      }
    </div>
  `,
})
export class BranchCreateFormComponent {
  branchCreated = output<void>();

  branchName = '';
  creating = signal(false);
  error = signal('');

  private branchService = inject(GitBranchCommandsService);
  private toastService = inject(ToastService);

  async create(): Promise<void> {
    const name = this.branchName.trim();
    if (!name) return;

    if (/\s/.test(name)) {
      this.error.set('Branch name cannot contain spaces');
      return;
    }

    this.creating.set(true);
    this.error.set('');

    try {
      await this.branchService.createBranch(name);
      this.branchName = '';
      this.toastService.success(`Created branch ${name}`);
      this.branchCreated.emit();
    } catch (e: unknown) {
      this.toastService.error(e instanceof Error ? e.message : String(e));
    } finally {
      this.creating.set(false);
    }
  }
}
