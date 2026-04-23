import { Component, inject } from '@angular/core';
import { ToastService, Toast } from '../../../Services/toast.service';
import { SvgIconComponent } from '../svg-icon/svg-icon';

@Component({
  selector: 'app-toast-container',
  imports: [SvgIconComponent],
  styles: [
    `
      .toast-enter {
        transform: translateX(0);
        opacity: 1;
      }
      .toast-exit {
        transform: translateX(100%);
        opacity: 0;
      }
      .toast-scroll {
        scrollbar-width: none;
      }
      .toast-scroll::-webkit-scrollbar {
        display: none;
      }
    `,
  ],
  template: `
    <div class="fixed bottom-5 right-5 z-[200] flex flex-col gap-2 items-end pointer-events-none">
      @for (toast of toastService.toasts(); track toast.id) {
        <div
          class="relative pointer-events-auto flex items-start gap-2.5 px-4 pt-2.5 pb-8 rounded-lg text-sm font-medium shadow-xl border backdrop-blur-sm transition-all duration-300"
          [class.translate-x-full]="toast.dismissing"
          [class.opacity-0]="toast.dismissing"
          [class.bg-green-500\/15]="toast.type === 'success'"
          [class.border-green-500\/25]="toast.type === 'success'"
          [class.text-green-300]="toast.type === 'success'"
          [class.shadow-\[0_0_12px_rgba\(34\,197\,94\,0\.2\)\]]="toast.type === 'success'"
          [class.bg-red-500\/15]="toast.type === 'error'"
          [class.border-red-500\/25]="toast.type === 'error'"
          [class.text-red-300]="toast.type === 'error'"
          [class.shadow-\[0_0_12px_rgba\(239\,68\,68\,0\.2\)\]]="toast.type === 'error'"
          [class.bg-blue-500\/15]="toast.type === 'info'"
          [class.border-blue-500\/25]="toast.type === 'info'"
          [class.text-blue-300]="toast.type === 'info'"
          [class.bg-yellow-500\/15]="toast.type === 'warning'"
          [class.border-yellow-500\/25]="toast.type === 'warning'"
          [class.text-yellow-300]="toast.type === 'warning'"
        >
          @if (toast.type === 'success') {
            <app-svg-icon name="check" class="w-4 h-4 shrink-0" />
          } @else if (toast.type === 'error') {
            <app-svg-icon name="alert-circle" class="w-4 h-4 shrink-0" />
          } @else if (toast.type === 'warning') {
            <app-svg-icon name="alert-triangle" class="w-4 h-4 shrink-0" />
          } @else {
            <app-svg-icon name="info" class="w-4 h-4 shrink-0" />
          }
          <span class="toast-scroll max-w-xs max-h-[30vh] overflow-y-auto">{{ toast.message }}</span>
          
          @if (toast.action) {
            <button
              (click)="toast.action.callback(); toastService.dismiss(toast.id)"
              class="ml-2 px-2 py-1 rounded bg-white/10 hover:bg-white/20 border border-white/10 text-xs transition-colors cursor-pointer shrink-0"
            >
              {{ toast.action.label }}
            </button>
          }

          <button
            (click)="toastService.dismiss(toast.id)"
            class="ml-2 shrink-0 w-5 h-5 rounded-full flex items-center justify-center bg-white/10 hover:bg-white/25 transition-colors cursor-pointer"
            aria-label="Dismiss"
          >
            <app-svg-icon name="close" class="w-3.5 h-3.5" />
          </button>
          <button
            (click)="copy(toast.message, toast.id)"
            class="absolute bottom-2 right-2 w-6 h-6 rounded-full flex items-center justify-center bg-white/10 hover:bg-white/25 transition-colors cursor-pointer"
            aria-label="Copy"
          >
            <app-svg-icon [name]="copiedIds.has(toast.id) ? 'check' : 'copy'" class="w-4 h-4 transition-all duration-200" />
          </button>
        </div>
      }
    </div>
  `,
})
export class ToastContainerComponent {
  toastService = inject(ToastService);
  copiedIds = new Set<number>();

  copy(message: string, id: number) {
    navigator.clipboard.writeText(message);
    this.copiedIds.add(id);
    setTimeout(() => {
      this.copiedIds.delete(id);
    }, 3000);
  }
}
