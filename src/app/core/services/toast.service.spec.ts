import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { ToastService } from './toast.service';

describe('ToastService', () => {
  let service: ToastService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [ToastService],
    });
    service = TestBed.inject(ToastService);
  });

  afterEach(() => {
    service.clearAll();
    vi.useRealTimers();
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('should add toast notification to toasts signal', () => {
    service.success('Operation succeeded');
    const toasts = service.toasts();
    expect(toasts.length).toBe(1);
    expect(toasts[0].message).toBe('Operation succeeded');
    expect(toasts[0].type).toBe('success');
  });

  it('should remove toast by id', () => {
    service.info('Info message');
    const toastId = service.toasts()[0].id;
    service.removeToast(toastId);
    expect(service.toasts().length).toBe(0);
  });

  it('should clear all toasts', () => {
    service.success('Toast 1');
    service.error('Toast 2');
    expect(service.toasts().length).toBe(2);
    service.clearAll();
    expect(service.toasts().length).toBe(0);
  });

  it('runs an action without running its expiration callback', () => {
    vi.useFakeTimers();
    const onAction = vi.fn();
    const onExpire = vi.fn();
    const toastId = service.showMessage('Quote deleted', 'info', 5000, {
      label: 'Undo',
      onAction,
      onExpire,
    });

    service.performAction(toastId);
    vi.advanceTimersByTime(5000);

    expect(onAction).toHaveBeenCalledOnce();
    expect(onExpire).not.toHaveBeenCalled();
    expect(service.toasts()).toHaveLength(0);
  });

  it('runs an action toast expiration callback when its duration ends', () => {
    vi.useFakeTimers();
    const onAction = vi.fn();
    const onExpire = vi.fn();
    service.showMessage('Quote deleted', 'info', 5000, {
      label: 'Undo',
      onAction,
      onExpire,
    });

    vi.advanceTimersByTime(5000);

    expect(onAction).not.toHaveBeenCalled();
    expect(onExpire).toHaveBeenCalledOnce();
    expect(service.toasts()).toHaveLength(0);
  });

  it('runs pending action expiration callbacks when all toasts are cleared', () => {
    vi.useFakeTimers();
    const onExpire = vi.fn();
    service.showMessage('Quote deleted', 'info', 5000, {
      label: 'Undo',
      onAction: vi.fn(),
      onExpire,
    });

    service.clearAll();

    expect(onExpire).toHaveBeenCalledOnce();
    expect(service.toasts()).toHaveLength(0);
  });
});
