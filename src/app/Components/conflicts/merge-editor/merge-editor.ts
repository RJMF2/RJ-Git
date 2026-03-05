import { Component, input, output, signal, computed, viewChild, effect, ElementRef } from '@angular/core';
import { MergeEditorPaneComponent } from './merge-editor-pane';
import { AlignedRow, MergeChunk, MergePaneLine, ChunkResolution } from '../../../Models/conflict.models';
import { GitConflictService } from '../../../Services/git-conflict.service';

@Component({
  selector: 'app-merge-editor',
  imports: [MergeEditorPaneComponent],
  styles: [`
    .chunk-action-gutter {
      width: 32px;
    }
    .chunk-action-btn {
      transition: all 0.15s ease;
    }
    .chunk-action-btn:hover {
      transform: scale(1.15);
    }
    .gutter-scroll {
      overflow-y: auto;
      scrollbar-width: none;
      -ms-overflow-style: none;
    }
    .gutter-scroll::-webkit-scrollbar {
      display: none;
    }
  `],
  template: `
    @if (chunks().length === 0) {
      <div class="flex items-center justify-center h-full text-text-secondary text-sm">
        Select a file to begin resolving conflicts
      </div>
    } @else {
      <div class="flex h-full overflow-hidden">
        <!-- Left pane: Ours -->
        <div class="flex-1 min-w-0 border-r border-border">
          <app-merge-editor-pane
            #leftPane
            title="Yours (Local)"
            side="left"
            [lines]="leftLines()"
            (scrolled)="onPaneScroll($event, 'left')"
          />
        </div>

        <!-- Left action gutter -->
        <div #leftGutter class="chunk-action-gutter flex flex-col bg-bg-secondary border-r border-border shrink-0 pt-[33px] gutter-scroll">
          @for (row of alignedRows(); track $index) {
            <div class="merge-line flex items-center justify-center">
              @if (row.isConflict && row.isFirstRowOfChunk) {
                <button
                  class="chunk-action-btn w-5 h-5 rounded flex items-center justify-center text-blue-400 hover:bg-blue-500/20"
                  title="Accept yours"
                  (click)="acceptChunk(row.chunkId, 'accept-ours')"
                >
                  <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
                    <path d="M9 5l7 7-7 7" />
                  </svg>
                </button>
              }
            </div>
          }
        </div>

        <!-- Center pane: Result -->
        <div class="flex-1 min-w-0 border-r border-border">
          <app-merge-editor-pane
            #centerPane
            title="Result"
            side="center"
            [lines]="centerLines()"
            (scrolled)="onPaneScroll($event, 'center')"
            (lineEdited)="onCenterLineEdited($event)"
          />
        </div>

        <!-- Right action gutter -->
        <div #rightGutter class="chunk-action-gutter flex flex-col bg-bg-secondary border-r border-border shrink-0 pt-[33px] gutter-scroll">
          @for (row of alignedRows(); track $index) {
            <div class="merge-line flex items-center justify-center">
              @if (row.isConflict && row.isFirstRowOfChunk) {
                <button
                  class="chunk-action-btn w-5 h-5 rounded flex items-center justify-center text-green-400 hover:bg-green-500/20"
                  title="Accept theirs"
                  (click)="acceptChunk(row.chunkId, 'accept-theirs')"
                >
                  <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
                    <path d="M15 19l-7-7 7-7" />
                  </svg>
                </button>
              }
            </div>
          }
        </div>

        <!-- Right pane: Theirs -->
        <div class="flex-1 min-w-0">
          <app-merge-editor-pane
            #rightPane
            title="Theirs (Remote)"
            side="right"
            [lines]="rightLines()"
            (scrolled)="onPaneScroll($event, 'right')"
          />
        </div>
      </div>
    }
  `,
})
export class MergeEditorComponent {
  chunks = input.required<MergeChunk[]>();
  chunkResolved = output<{ chunkId: number; resolution: ChunkResolution }>();
  centerEdited = output<{ chunkId: number; content: string }>();

  leftPane = viewChild<MergeEditorPaneComponent>('leftPane');
  centerPane = viewChild<MergeEditorPaneComponent>('centerPane');
  rightPane = viewChild<MergeEditorPaneComponent>('rightPane');
  leftGutterRef = viewChild<ElementRef<HTMLElement>>('leftGutter');
  rightGutterRef = viewChild<ElementRef<HTMLElement>>('rightGutter');

  private syncing = false;

  constructor(private conflictService: GitConflictService) {}

  alignedRows = computed(() => {
    return this.conflictService.buildAlignedRows(this.chunks());
  });

  leftLines = computed(() => this.alignedRows().map(r => r.leftLine));
  centerLines = computed(() => this.alignedRows().map(r => r.centerLine));
  rightLines = computed(() => this.alignedRows().map(r => r.rightLine));

  onPaneScroll(pos: { scrollTop: number; scrollLeft: number }, source: string): void {
    if (this.syncing) return;
    this.syncing = true;

    requestAnimationFrame(() => {
      if (source !== 'left') this.leftPane()?.setScroll(pos.scrollTop, pos.scrollLeft);
      if (source !== 'center') this.centerPane()?.setScroll(pos.scrollTop, pos.scrollLeft);
      if (source !== 'right') this.rightPane()?.setScroll(pos.scrollTop, pos.scrollLeft);

      // Sync gutter scroll
      const leftGutter = this.leftGutterRef()?.nativeElement;
      const rightGutter = this.rightGutterRef()?.nativeElement;
      if (leftGutter) leftGutter.scrollTop = pos.scrollTop;
      if (rightGutter) rightGutter.scrollTop = pos.scrollTop;

      this.syncing = false;
    });
  }

  acceptChunk(chunkId: number, resolution: ChunkResolution): void {
    this.chunkResolved.emit({ chunkId, resolution });
  }

  onCenterLineEdited(event: { index: number; content: string }): void {
    const row = this.alignedRows()[event.index];
    if (row && row.isConflict) {
      this.centerEdited.emit({ chunkId: row.chunkId, content: event.content });
    }
  }
}
