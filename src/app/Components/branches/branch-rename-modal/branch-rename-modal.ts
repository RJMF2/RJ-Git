import { Component, input, output, signal, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-branch-rename-modal',
  imports: [FormsModule],
  template: `
    <div class="fixed inset-0 z-50 flex items-center justify-center bg-black/50" (click)="onBackdropClick($event)">
      <div class="w-80 rounded-lg bg-bg-secondary border border-border shadow-xl p-4" (click)="$event.stopPropagation()">
        <h3 class="text-sm font-semibold text-text-primary mb-3">Rename Branch</h3>
        <p class="text-xs text-text-secondary mb-3">Renaming <span class="text-accent font-medium">{{ branchName() }}</span></p>
        <input
          #nameInput
          type="text"
          [(ngModel)]="newName"
          placeholder="New branch name"
          class="w-full px-3 py-1.5 rounded-md bg-bg-tertiary border border-border text-sm text-text-primary placeholder:text-text-secondary/50 focus:outline-none focus:border-accent mb-3"
          (keydown.enter)="onConfirm()"
          (keydown.escape)="cancelled.emit()" />
        @if (error()) {
          <p class="text-xs text-red-400 mb-2">{{ error() }}</p>
        }
        <div class="flex gap-2 justify-end">
          <button
            (click)="cancelled.emit()"
            class="px-3 py-1.5 rounded-md text-xs text-text-secondary hover:text-text-primary hover:bg-bg-hover transition-colors">
            Cancel
          </button>
          <button
            (click)="onConfirm()"
            [disabled]="!newName.trim() || newName.trim() === branchName()"
            class="px-3 py-1.5 rounded-md text-xs font-medium bg-accent text-white disabled:opacity-40 disabled:cursor-not-allowed hover:opacity-90 transition-opacity">
            Rename
          </button>
        </div>
      </div>
    </div>
  `,
})
export class BranchRenameModalComponent implements OnInit {
  branchName = input.required<string>();
  confirmed = output<string>();
  cancelled = output<void>();

  newName = '';
  error = signal('');

  ngOnInit(): void {
    this.newName = this.branchName();
  }

  onConfirm(): void {
    const trimmed = this.newName.trim();
    if (!trimmed || trimmed === this.branchName()) return;
    if (!/^[a-zA-Z0-9._\-/]+$/.test(trimmed)) {
      this.error.set('Invalid branch name. Use letters, numbers, -, _, /, or .');
      return;
    }
    this.confirmed.emit(trimmed);
  }

  onBackdropClick(event: MouseEvent): void {
    if (event.target === event.currentTarget) {
      this.cancelled.emit();
    }
  }
}
