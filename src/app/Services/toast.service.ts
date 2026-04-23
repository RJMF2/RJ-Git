import { Injectable, signal } from '@angular/core';

export type ToastType = 'success' | 'error' | 'info' | 'warning';

export interface ToastAction {
  label: string;
  callback: () => void;
}

export interface Toast {
  id: number;
  message: string;
  type: ToastType;
  dismissing: boolean;
  action?: ToastAction;
}

@Injectable({ providedIn: 'root' })
export class ToastService {
  private _toasts = signal<Toast[]>([]);
  readonly toasts = this._toasts.asReadonly();
  private nextId = 0;
  private timers = new Map<number, ReturnType<typeof setTimeout>>();

  success(message: string, duration = 5000): void {
    this.show(message, 'success', duration);
  }

  error(message: string, action?: ToastAction): void {
    if (action) {
      this.showPersistent(message, 'error', action);
    } else {
      this.showPersistent(message, 'error');
    }
  }

  info(message: string, duration = 3500): void {
    this.show(message, 'info', duration);
  }

  warning(message: string, duration = 4000): void {
    this.show(message, 'warning', duration);
  }

  dismiss(id: number): void {
    this.startDismiss(id);
  }

  private show(message: string, type: ToastType, duration: number): void {
    const id = this.nextId++;
    this._toasts.update(list => [...list, { id, message, type, dismissing: false }]);

    const dismissDelay = Math.max(duration - 300, 0);
    const timer = setTimeout(() => {
      this.startDismiss(id);
    }, dismissDelay);
    this.timers.set(id, timer);
  }

  private showPersistent(message: string, type: ToastType, action?: ToastAction): void {
    const id = this.nextId++;
    this._toasts.update(list => [...list, { id, message, type, dismissing: false, action }]);
    // No timer — stays until manually dismissed
  }

  private startDismiss(id: number): void {
    const existing = this.timers.get(id);
    if (existing) {
      clearTimeout(existing);
      this.timers.delete(id);
    }
    this._toasts.update(list =>
      list.map(t => (t.id === id ? { ...t, dismissing: true } : t))
    );
    setTimeout(() => {
      this._toasts.update(list => list.filter(t => t.id !== id));
    }, 300);
  }
}
