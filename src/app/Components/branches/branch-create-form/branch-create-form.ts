import { Component, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { GitBranchCommandsService } from '../../../Services/git-branch-commands.service';

@Component({
  selector: 'app-branch-create-form',
  imports: [FormsModule],
  template: `
    <div class="px-3 py-2 border-b border-border">
      <div class="flex items-center gap-2">
        <input
          type="text"
          [(ngModel)]="branchName"
          (keydown.enter)="create()"
          placeholder="New branch name..."
          class="flex-1 px-2.5 py-1.5 rounded-md bg-bg-tertiary border border-border text-sm text-text-primary placeholder:text-text-secondary/50 focus:outline-none focus:border-accent" />
        <button
          (click)="create()"
          [disabled]="creating()"
          class="px-3 py-1.5 rounded-md text-sm font-medium text-white accent-gradient hover:opacity-90 transition-opacity disabled:opacity-50">
          @if (creating()) {
            <svg class="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
              <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
              <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"></path>
            </svg>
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

  constructor(private branchService: GitBranchCommandsService) {}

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
      this.branchCreated.emit();
    } catch (e: unknown) {
      this.error.set(e instanceof Error ? e.message : String(e));
    } finally {
      this.creating.set(false);
    }
  }
}
