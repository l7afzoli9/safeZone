import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

type ToastModule = typeof import('../Toast');

async function loadToast(): Promise<ToastModule> {
  vi.resetModules();
  return import('../Toast');
}

describe('urgent toast fallback (safety-critical feedback path)', () => {
  beforeEach(() => {
    vi.doUnmock('sonner');
  });

  afterEach(() => {
    vi.doUnmock('sonner');
    vi.resetModules();
  });

  it('shows the message in the fallback banner when the toaster cannot load', async () => {
    vi.doMock('sonner', () => {
      throw new Error('toaster unavailable');
    });

    const { toast, getUrgentFallbackSnapshot } = await loadToast();
    toast.error('Report saved');
    await new Promise((resolve) => setTimeout(resolve, 0));

    const snapshot = getUrgentFallbackSnapshot();
    expect(snapshot.failed).toBe(true);
    expect(snapshot.messages.map((m) => m.message)).toContain('Report saved');
  });

  it('dismisses only the requested fallback message', async () => {
    vi.doMock('sonner', () => {
      throw new Error('toaster unavailable');
    });

    const { toast, getUrgentFallbackSnapshot, dismissUrgentFallback } = await loadToast();
    toast.info('First');
    toast.info('Second');
    await new Promise((resolve) => setTimeout(resolve, 0));

    const [first] = getUrgentFallbackSnapshot().messages;
    expect(first).toBeDefined();
    dismissUrgentFallback(first.id);

    expect(getUrgentFallbackSnapshot().messages.map((m) => m.message)).toEqual(['Second']);
  });

  it('does not queue anything while the toaster works', async () => {
    const sonnerToast = { success: vi.fn(), error: vi.fn(), info: vi.fn(), dismiss: vi.fn() };
    vi.doMock('sonner', () => ({ toast: sonnerToast }));

    const { toast, getUrgentFallbackSnapshot } = await loadToast();
    toast.success('All good');
    await new Promise((resolve) => setTimeout(resolve, 0));

    expect(sonnerToast.success).toHaveBeenCalledWith('All good');
    expect(getUrgentFallbackSnapshot().messages).toHaveLength(0);
  });
});
