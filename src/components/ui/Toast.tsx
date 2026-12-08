export interface UrgentToastItem {
  id: number;
  message: string;
}

type Listener = () => void;

let nextId = 1;
let toasterMounted = false;
let toasterFailed = false;
let fallbackMessages: UrgentToastItem[] = [];
const listeners = new Set<Listener>();

function emitChange(): void {
  listeners.forEach((listener) => listener());
}

export function subscribeUrgentFallback(listener: Listener): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function getUrgentFallbackSnapshot(): {
  mounted: boolean;
  failed: boolean;
  messages: UrgentToastItem[];
} {
  return {
    mounted: toasterMounted,
    failed: toasterFailed,
    messages: fallbackMessages,
  };
}

export function markToasterMounted(mounted: boolean): void {
  toasterMounted = mounted;
  if (mounted) {
    toasterFailed = false;
  }
  emitChange();
}

export function markToasterFailed(): void {
  toasterFailed = true;
  toasterMounted = false;
  emitChange();
}

export function dismissUrgentFallback(id?: number): void {
  fallbackMessages =
    id === undefined ? [] : fallbackMessages.filter((item) => item.id !== id);
  emitChange();
}

function enqueueUrgentFallback(message: string): number {
  const id = nextId++;
  fallbackMessages = [...fallbackMessages, { id, message }].slice(-10);
  emitChange();
  return id;
}

function invokeSonner(method: 'success' | 'error' | 'info', message: string): void {
  void import('sonner')
    .then(({ toast: sonnerToast }) => {
      sonnerToast[method](message);
    })
    .catch(() => {
      // The toaster failed to load: surface the message in the fallback banner
      // instead of dropping the user feedback on the floor.
      markToasterFailed();
      enqueueUrgentFallback(message);
    });
}

export const toast = {
  success(message: string): void {
    invokeSonner('success', message);
  },
  error(message: string): void {
    invokeSonner('error', message);
  },
  info(message: string): void {
    invokeSonner('info', message);
  },
  dismiss(): void {
    void import('sonner')
      .then(({ toast: sonnerToast }) => {
        sonnerToast.dismiss();
      })
      .catch(() => {});
  },
};

export function notifyUrgentSuccess(message: string): void {
  enqueueUrgentFallback(message);
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('amin:urgent-toast'));
  }
  invokeSonner('success', message);
}
