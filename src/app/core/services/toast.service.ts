import { signal, Service } from '@angular/core';
import { Toast, ToastAction, ToastType } from '../models/toast.model';

@Service()
export class ToastService {
  private readonly _toasts = signal<Toast[]>([]);
  readonly toasts = this._toasts.asReadonly();

  private counter = 0;
  private readonly activeTimers = new Map<number, ReturnType<typeof setTimeout>>();

  showMessage(
    message: string,
    type: ToastType = 'info',
    duration: number = 3500,
    action?: ToastAction,
  ): number {
    const id = ++this.counter;
    const toast: Toast = { id, message, type, duration, action };

    this._toasts.update((existing) => [...existing, toast]);

    if (duration > 0) {
      const timer = setTimeout(() => {
        this.removeToast(id);
        action?.onExpire();
      }, duration);
      this.activeTimers.set(id, timer);
    }
    return id;
  }

  success(message: string, duration?: number): void {
    this.showMessage(message, 'success', duration);
  }

  error(message: string, duration?: number): void {
    this.showMessage(message, 'error', duration);
  }

  info(message: string, duration?: number): void {
    this.showMessage(message, 'info', duration);
  }

  warning(message: string, duration?: number): void {
    this.showMessage(message, 'warning', duration);
  }

  performAction(id: number): void {
    const toast = this._toasts().find((item) => item.id === id);
    if (!toast?.action) return;
    this.removeToast(id);
    toast.action.onAction();
  }

  removeToast(id: number): void {
    const timer = this.activeTimers.get(id);
    if (timer) {
      clearTimeout(timer);
      this.activeTimers.delete(id);
    }
    this._toasts.update((toasts) => toasts.filter((t) => t.id !== id));
  }

  clearAll(): void {
    const expirationActions = this._toasts()
      .map((toast) => toast.action?.onExpire)
      .filter((action): action is () => void => action !== undefined);
    this.activeTimers.forEach((timer) => clearTimeout(timer));
    this.activeTimers.clear();
    this._toasts.set([]);
    expirationActions.forEach((action) => action());
  }
}
