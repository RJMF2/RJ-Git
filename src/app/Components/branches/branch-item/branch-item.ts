import { Component, input, output } from '@angular/core';
import { BranchInfo } from '../../../Services/git-branch-commands.service';

@Component({
  selector: 'app-branch-item',
  template: `
    <div
      class="group flex items-center gap-2 px-3 py-1.5 rounded-md cursor-pointer transition-colors"
      [class.bg-bg-hover]="selected()"
      [class.hover:bg-bg-hover]="!selected()"
      (click)="selectClick.emit()"
      (contextmenu)="onRightClick($event)">

      <!-- Branch icon -->
      <svg class="w-4 h-4 shrink-0" [class]="branch().isCurrent ? 'text-green-400' : 'text-text-secondary'" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="1.5">
        <path stroke-linecap="round" stroke-linejoin="round" d="M7.217 10.907a2.25 2.25 0 1 0 0 2.186m0-2.186c.18.324.283.696.283 1.093s-.103.77-.283 1.093m0-2.186 9.566-5.314m-9.566 7.5 9.566 5.314m0 0a2.25 2.25 0 1 0 3.935 2.186 2.25 2.25 0 0 0-3.935-2.186Zm0-12.814a2.25 2.25 0 1 0 3.933-2.185 2.25 2.25 0 0 0-3.933 2.185Z" />
      </svg>

      <!-- Branch name -->
      <span class="flex-1 text-sm text-text-primary truncate">{{ branch().name }}</span>

      <!-- Badges -->
      @if (branch().isCurrent) {
        <span class="text-[10px] font-medium px-1.5 py-0.5 rounded bg-green-500/20 text-green-400">current</span>
      }
      @if (branch().isRemote) {
        <span class="text-[10px] font-medium px-1.5 py-0.5 rounded bg-gray-500/20 text-text-secondary">remote</span>
      }

      <!-- Hover action buttons -->
      @if (!branch().isCurrent && !branch().isRemote) {
        <div class="hidden group-hover:flex items-center gap-1">
          <button
            (click)="$event.stopPropagation(); switchClick.emit()"
            class="p-1 rounded hover:bg-bg-tertiary text-text-secondary hover:text-accent transition-colors"
            title="Switch">
            <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="1.5">
              <path stroke-linecap="round" stroke-linejoin="round" d="M7.5 21 3 16.5m0 0L7.5 12M3 16.5h13.5m0-13.5L21 7.5m0 0L16.5 12M21 7.5H7.5" />
            </svg>
          </button>
          <button
            (click)="$event.stopPropagation(); mergeClick.emit()"
            class="p-1 rounded hover:bg-bg-tertiary text-text-secondary hover:text-accent transition-colors"
            title="Merge">
            <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="1.5">
              <path stroke-linecap="round" stroke-linejoin="round" d="M3 7.5 7.5 3m0 0L12 7.5M7.5 3v13.5m13.5 0L16.5 21m0 0L12 16.5m4.5 4.5V7.5" />
            </svg>
          </button>
          <button
            (click)="$event.stopPropagation(); deleteClick.emit()"
            class="p-1 rounded hover:bg-bg-tertiary text-text-secondary hover:text-red-400 transition-colors"
            title="Delete">
            <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="1.5">
              <path stroke-linecap="round" stroke-linejoin="round" d="m14.74 9-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 0 1-2.244 2.077H8.084a2.25 2.25 0 0 1-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 0 0-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 0 1 3.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 0 0-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 0 0-7.5 0" />
            </svg>
          </button>
        </div>
      }
    </div>
  `,
})
export class BranchItemComponent {
  branch = input.required<BranchInfo>();
  selected = input(false);
  selectClick = output<void>();
  switchClick = output<void>();
  deleteClick = output<void>();
  mergeClick = output<void>();
  contextMenu = output<{ x: number; y: number }>();

  onRightClick(event: MouseEvent): void {
    event.preventDefault();
    event.stopPropagation();
    this.contextMenu.emit({ x: event.clientX, y: event.clientY });
  }
}
