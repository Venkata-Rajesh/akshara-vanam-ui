export type ToastType = 'success' | 'error' | 'info' | 'warning';

export interface ToastAction {
  label: string;
  onAction: () => void;
  onExpire: () => void;
}

export interface Toast {
  id: number;
  message: string;
  type: ToastType;
  duration?: number;
  action?: ToastAction;
}
