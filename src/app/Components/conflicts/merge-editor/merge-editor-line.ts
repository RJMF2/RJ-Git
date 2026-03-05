import { Component, input, output } from '@angular/core';
import { MergePaneLine } from '../../../Models/conflict.models';

@Component({
  selector: 'app-merge-editor-line',
  template: `
    <div
      class="merge-line flex items-stretch font-mono text-xs"
      [class.bg-diff-conflict]="line().type === 'conflict'"
      [class.bg-diff-ours]="line().type === 'added' && side() === 'left'"
      [class.bg-diff-theirs]="line().type === 'added' && side() === 'right'"
      [class.bg-diff-resolved]="line().type === 'resolved'"
      [class.merge-line-empty]="line().type === 'empty'"
    >
      <!-- Gutter indicator -->
      <div
        class="w-0.5 shrink-0"
        [class.bg-amber-500]="line().type === 'conflict'"
        [class.bg-blue-500]="line().type === 'added' && side() === 'left'"
        [class.bg-green-500]="line().type === 'added' && side() === 'right'"
        [class.bg-accent]="line().type === 'resolved'"
      ></div>

      <!-- Line number -->
      <div class="w-10 shrink-0 text-right pr-2 text-text-secondary/40 select-none leading-7">
        @if (line().lineNumber !== null) {
          {{ line().lineNumber }}
        }
      </div>

      <!-- Content -->
      @if (editable() && line().type !== 'empty') {
        <span
          class="flex-1 px-2 leading-7 whitespace-pre outline-none cursor-text"
          contenteditable="true"
          [textContent]="line().content"
          (blur)="onContentChange($event)"
          (keydown.enter)="$event.stopPropagation()"
        ></span>
      } @else {
        <span class="flex-1 px-2 leading-7 whitespace-pre select-text">{{ line().content }}</span>
      }
    </div>
  `,
})
export class MergeEditorLineComponent {
  line = input.required<MergePaneLine>();
  side = input<'left' | 'center' | 'right'>('left');
  editable = input(false);
  contentChanged = output<string>();

  onContentChange(event: FocusEvent): void {
    const el = event.target as HTMLElement;
    this.contentChanged.emit(el.textContent ?? '');
  }
}
