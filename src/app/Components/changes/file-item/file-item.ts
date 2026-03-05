import { Component, input, output } from '@angular/core';

export interface FileEntry {
  name: string;
  path: string;
  status: 'M' | 'A' | 'D' | 'R' | 'U';
  checked: boolean;
}

@Component({
  selector: 'app-file-item',
  template: `
    <div
      class="flex items-center gap-3 px-3 py-2.5 rounded-md cursor-pointer transition-all"
      [class.neon-selected]="selected()"
      [class.hover:bg-bg-hover]="!selected()"
      [class.hover:shadow-[inset_0_0_12px_rgba(168,85,247,0.05)]]="!selected()"
      (click)="fileClick.emit()">
      <input
        type="checkbox"
        [checked]="file().checked"
        (click)="$event.stopPropagation()"
        (change)="checkToggle.emit()"
        class="w-3.5 h-3.5 rounded accent-accent bg-bg-tertiary border-border cursor-pointer" />
      <span class="flex-1 text-sm text-text-primary truncate">{{ file().name }}</span>
      <span
        class="text-xs font-medium px-1.5 py-0.5 rounded"
        [class]="statusClass()">
        {{ file().status }}
      </span>
    </div>
  `,
})
export class FileItemComponent {
  file = input.required<FileEntry>();
  selected = input(false);
  fileClick = output<void>();
  checkToggle = output<void>();

  statusClass(): string {
    const base = 'text-xs font-medium px-1.5 py-0.5 rounded ';
    switch (this.file().status) {
      case 'M': return base + 'bg-amber-500/20 text-amber-400 shadow-[0_0_4px_rgba(245,158,11,0.15)]';
      case 'A': return base + 'bg-green-500/20 text-green-400 shadow-[0_0_4px_rgba(34,197,94,0.15)]';
      case 'D': return base + 'bg-red-500/20 text-red-400 shadow-[0_0_4px_rgba(239,68,68,0.15)]';
      case 'R': return base + 'bg-blue-500/20 text-blue-400 shadow-[0_0_4px_rgba(59,130,246,0.15)]';
      default: return base + 'bg-gray-500/20 text-gray-400';
    }
  }
}
