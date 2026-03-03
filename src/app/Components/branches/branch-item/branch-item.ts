import { Component, input, output } from '@angular/core';
import { BranchInfo } from '../../../Services/git-branch-commands.service';
import { SvgIconComponent } from '../../shared/svg-icon/svg-icon';

@Component({
  selector: 'app-branch-item',
  imports: [SvgIconComponent],
  template: `
    <div
      class="group flex items-center gap-2 px-3 py-1.5 rounded-md cursor-pointer transition-colors"
      [class.bg-bg-hover]="selected()"
      [class.hover:bg-bg-hover]="!selected()"
      (click)="selectClick.emit()"
      (contextmenu)="onRightClick($event)">

      <!-- Branch icon -->
      <app-svg-icon name="branch" class="w-4 h-4 shrink-0" [class]="branch().isCurrent ? 'text-green-400' : 'text-text-secondary'" />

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
            <app-svg-icon name="switch-arrows" class="w-3.5 h-3.5" />
          </button>
          <button
            (click)="$event.stopPropagation(); mergeClick.emit()"
            class="p-1 rounded hover:bg-bg-tertiary text-text-secondary hover:text-accent transition-colors"
            title="Merge">
            <app-svg-icon name="merge" class="w-3.5 h-3.5" />
          </button>
          <button
            (click)="$event.stopPropagation(); deleteClick.emit()"
            class="p-1 rounded hover:bg-bg-tertiary text-text-secondary hover:text-red-400 transition-colors"
            title="Delete">
            <app-svg-icon name="trash" class="w-3.5 h-3.5" />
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
