import { Component, input, output, ElementRef, viewChild } from '@angular/core';
import { MergePaneLine } from '../../../Models/conflict.models';
import { MergeEditorLineComponent } from './merge-editor-line';

@Component({
  selector: 'app-merge-editor-pane',
  imports: [MergeEditorLineComponent],
  template: `
    <div class="flex flex-col h-full overflow-hidden">
      <!-- Header -->
      <div
        class="flex items-center px-3 py-2 text-xs font-semibold tracking-wide uppercase border-b border-border shrink-0"
        [class.text-blue-400]="side() === 'left'"
        [class.text-accent]="side() === 'center'"
        [class.text-green-400]="side() === 'right'"
        [style.background]="headerBg()"
      >
        {{ title() }}
      </div>

      <!-- Lines container -->
      <div
        #scrollContainer
        class="flex-1 overflow-auto bg-bg-primary"
        (scroll)="onScroll($event)"
      >
        @for (line of lines(); track $index) {
          <app-merge-editor-line
            [line]="line"
            [side]="side()"
            [editable]="side() === 'center' && line.type !== 'empty'"
            (contentChanged)="onLineContentChanged($index, $event)"
          />
        }
      </div>
    </div>
  `,
})
export class MergeEditorPaneComponent {
  title = input.required<string>();
  side = input.required<'left' | 'center' | 'right'>();
  lines = input.required<MergePaneLine[]>();
  scrolled = output<{ scrollTop: number; scrollLeft: number }>();
  lineEdited = output<{ index: number; content: string }>();

  scrollContainer = viewChild<ElementRef<HTMLDivElement>>('scrollContainer');

  headerBg(): string {
    switch (this.side()) {
      case 'left': return 'rgba(59, 130, 246, 0.08)';
      case 'center': return 'rgba(124, 58, 237, 0.08)';
      case 'right': return 'rgba(34, 197, 94, 0.08)';
    }
  }

  onScroll(event: Event): void {
    const el = event.target as HTMLElement;
    this.scrolled.emit({ scrollTop: el.scrollTop, scrollLeft: el.scrollLeft });
  }

  setScroll(scrollTop: number, scrollLeft: number): void {
    const el = this.scrollContainer()?.nativeElement;
    if (el) {
      el.scrollTop = scrollTop;
      el.scrollLeft = scrollLeft;
    }
  }

  onLineContentChanged(index: number, content: string): void {
    this.lineEdited.emit({ index, content });
  }
}
