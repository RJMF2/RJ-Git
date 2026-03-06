import { Component, input } from '@angular/core';

export interface DiffLineData {
  type: 'add' | 'remove' | 'context' | 'header';
  lineNumOld?: number;
  lineNumNew?: number;
  content: string;
}

export interface SplitLinePair {
  type: 'header' | 'pair' | 'context';
  left?: DiffLineData;
  right?: DiffLineData;
}

@Component({
  selector: 'app-diff-line',
  template: `
    <div
      class="flex font-mono text-xs leading-7 w-fit min-w-full"
      [class]="lineBackground()">
      <span class="w-12 text-right pr-2 select-none text-text-secondary/50 shrink-0 sticky left-0 z-10" [class]="stickyBg()">
        {{ line().lineNumOld ?? '' }}
      </span>
      <span class="w-12 text-right pr-2 select-none text-text-secondary/50 shrink-0 sticky left-12 z-10" [class]="stickyBg()">
        {{ line().lineNumNew ?? '' }}
      </span>
      <span class="px-3 flex-1 whitespace-pre" [class]="textColor()">{{ line().content }}</span>
    </div>
  `,
})
export class DiffLineComponent {
  line = input.required<DiffLineData>();

  lineBackground(): string {
    switch (this.line().type) {
      case 'add': return 'bg-diff-add border-l-2 border-green-400/40';
      case 'remove': return 'bg-diff-remove border-l-2 border-red-400/40';
      case 'header': return 'bg-bg-tertiary';
      default: return '';
    }
  }

  stickyBg(): string {
    switch (this.line().type) {
      case 'add': return 'bg-diff-add';
      case 'remove': return 'bg-diff-remove';
      case 'header': return 'bg-bg-tertiary';
      default: return 'bg-bg-primary';
    }
  }

  textColor(): string {
    switch (this.line().type) {
      case 'add': return 'text-diff-add-text';
      case 'remove': return 'text-diff-remove-text';
      case 'header': return 'text-accent';
      default: return 'text-text-primary';
    }
  }
}
