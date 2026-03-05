import { Component, input, output, ElementRef, HostListener } from '@angular/core';

export interface ContextMenuItem {
  label: string;
  action: () => void;
  cssClass?: string;
  separator?: boolean;
}

@Component({
  selector: 'app-context-menu',
  template: `
    <div
      class="fixed z-50 min-w-[160px] py-1 rounded-md glass-effect shadow-lg shadow-black/40"
      [style.left.px]="x()"
      [style.top.px]="y()">
      @for (item of items(); track item.label) {
        @if (item.separator) {
          <div class="my-1 border-t border-border/50"></div>
        }
        <button
          (click)="onItemClick(item)"
          class="w-full text-left px-4 py-2 text-sm transition-all hover:bg-bg-hover hover:shadow-[inset_0_0_12px_rgba(168,85,247,0.05)]"
          [class]="item.cssClass || 'text-text-primary'">
          {{ item.label }}
        </button>
      }
    </div>
  `,
})
export class ContextMenuComponent {
  items = input.required<ContextMenuItem[]>();
  x = input.required<number>();
  y = input.required<number>();
  closed = output<void>();

  constructor(private elementRef: ElementRef) {}

  onItemClick(item: ContextMenuItem): void {
    item.action();
    this.closed.emit();
  }

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent): void {
    if (!this.elementRef.nativeElement.contains(event.target)) {
      this.closed.emit();
    }
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    this.closed.emit();
  }
}
