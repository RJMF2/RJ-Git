import { Component, computed, input, signal } from '@angular/core';
import { DiffHeaderComponent } from './diff-header/diff-header';
import { DiffLineComponent, DiffLineData, SplitLinePair } from './diff-line/diff-line';
import { SvgIconComponent } from '../svg-icon/svg-icon';

function buildSplitLines(lines: DiffLineData[]): SplitLinePair[] {
  const result: SplitLinePair[] = [];
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    if (line.type === 'header') {
      result.push({ type: 'header', left: line, right: line });
      i++;
    } else if (line.type === 'context') {
      result.push({ type: 'context', left: line, right: line });
      i++;
    } else if (line.type === 'remove' || line.type === 'add') {
      const removes: DiffLineData[] = [];
      const adds: DiffLineData[] = [];
      while (i < lines.length && lines[i].type === 'remove') {
        removes.push(lines[i++]);
      }
      while (i < lines.length && lines[i].type === 'add') {
        adds.push(lines[i++]);
      }
      const maxLen = Math.max(removes.length, adds.length);
      for (let j = 0; j < maxLen; j++) {
        result.push({ type: 'pair', left: removes[j], right: adds[j] });
      }
    } else {
      i++;
    }
  }
  return result;
}

@Component({
  selector: 'app-diff-viewer',
  imports: [DiffHeaderComponent, DiffLineComponent, SvgIconComponent],
  host: { class: 'block h-full' },
  template: `
    <div class="flex flex-col h-full bg-bg-primary rounded-lg border border-border overflow-hidden shadow-[0_0_12px_rgba(168,85,247,0.05)]">
      @if (fileName()) {
        <app-diff-header [fileName]="fileName()" [filePath]="filePath()" [viewMode]="viewMode()" (viewModeChange)="viewMode.set($event)" />
        <div [class]="viewMode() === 'split' ? 'flex-1 overflow-hidden flex flex-col' : 'flex-1 overflow-auto'">
          @if (lines().length > 0) {
            @if (viewMode() === 'unified') {
              @for (line of lines(); track $index) {
                <app-diff-line [line]="line" />
              }
            } @else {
              <!-- Split view: two-column layout -->
              <div class="flex flex-1 overflow-hidden">
                <!-- Left panel -->
                <div #leftPanel class="flex-1 min-w-0 overflow-auto"
                     (scroll)="syncScroll(leftPanel, rightPanel)">
                  @for (pair of splitLines(); track $index) {
                    @if (pair.type === 'header') {
                      <div class="flex font-mono text-xs leading-7 bg-bg-tertiary border-b border-border/20 w-fit min-w-full">
                        <span class="px-3 whitespace-pre text-accent">{{ pair.left?.content ?? '' }}</span>
                      </div>
                    } @else {
                      <div class="flex font-mono text-xs leading-7 border-b border-border/20 w-fit min-w-full" [class]="leftBg(pair)">
                        <span class="w-10 text-right pr-2 select-none text-text-secondary/50 shrink-0 sticky left-0 z-10" [class]="leftStickyBg(pair)">{{ pair.left?.lineNumOld ?? '' }}</span>
                        <span class="px-2 whitespace-pre" [class]="leftText(pair)">{{ pair.left?.content ?? '' }}</span>
                      </div>
                    }
                  }
                </div>

                <!-- Divider -->
                <div class="w-px bg-border shrink-0"></div>

                <!-- Right panel -->
                <div #rightPanel class="flex-1 min-w-0 overflow-auto"
                     (scroll)="syncScroll(rightPanel, leftPanel)">
                  @for (pair of splitLines(); track $index) {
                    @if (pair.type === 'header') {
                      <div class="flex font-mono text-xs leading-7 bg-bg-tertiary border-b border-border/20 w-fit min-w-full">
                        <span class="px-3 whitespace-pre text-accent">{{ pair.left?.content ?? '' }}</span>
                      </div>
                    } @else {
                      <div class="flex font-mono text-xs leading-7 border-b border-border/20 w-fit min-w-full" [class]="rightBg(pair)">
                        <span class="w-10 text-right pr-2 select-none text-text-secondary/50 shrink-0 sticky left-0 z-10" [class]="rightStickyBg(pair)">{{ pair.right?.lineNumNew ?? '' }}</span>
                        <span class="px-2 whitespace-pre" [class]="rightText(pair)">{{ pair.right?.content ?? '' }}</span>
                      </div>
                    }
                  }
                </div>
              </div>
            }
          } @else {
            <div class="flex items-center justify-center h-full text-sm text-text-secondary">
              No changes to display
            </div>
          }
        </div>
      } @else {
        <div class="flex flex-col items-center justify-center h-full gap-2 text-text-secondary">
          <app-svg-icon name="file-document" class="w-10 h-10 opacity-30 drop-shadow-[0_0_8px_rgba(168,85,247,0.2)]" />
          <span class="text-sm">{{ emptyMessage() }}</span>
        </div>
      }
    </div>
  `,
})
export class DiffViewerComponent {
  fileName = input('');
  filePath = input('');
  lines = input<DiffLineData[]>([]);
  emptyMessage = input('Select a file to view its diff');

  viewMode = signal<'unified' | 'split'>('split');
  splitLines = computed(() => buildSplitLines(this.lines()));

  private isSyncing = false;

  syncScroll(source: HTMLElement, target: HTMLElement): void {
    if (this.isSyncing) return;
    this.isSyncing = true;
    target.scrollTop = source.scrollTop;
    target.scrollLeft = source.scrollLeft;
    this.isSyncing = false;
  }

  leftStickyBg(pair: SplitLinePair): string {
    return pair.left?.type === 'remove' ? 'bg-diff-remove' : 'bg-bg-primary';
  }

  rightStickyBg(pair: SplitLinePair): string {
    return pair.right?.type === 'add' ? 'bg-diff-add' : 'bg-bg-primary';
  }

  leftBg(pair: SplitLinePair): string {
    return pair.left?.type === 'remove' ? 'bg-diff-remove border-l-2 border-red-400/40' : '';
  }

  rightBg(pair: SplitLinePair): string {
    return pair.right?.type === 'add' ? 'bg-diff-add border-l-2 border-green-400/40' : '';
  }

  leftText(pair: SplitLinePair): string {
    return pair.left?.type === 'remove' ? 'text-diff-remove-text' : 'text-text-primary';
  }

  rightText(pair: SplitLinePair): string {
    return pair.right?.type === 'add' ? 'text-diff-add-text' : 'text-text-primary';
  }
}
