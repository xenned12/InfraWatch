import { registerSW } from 'virtual:pwa-register';

export interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

declare global {
  interface WindowEventMap {
    beforeinstallprompt: BeforeInstallPromptEvent;
  }
}

type Listener = () => void;

let initialized = false;
let deferredPrompt: BeforeInstallPromptEvent | null = null;
let installed = false;
let swReady = false;
const listeners = new Set<Listener>();

function notify() {
  listeners.forEach((fn) => fn());
}

function detectStandalone(): boolean {
  if (typeof window === 'undefined') return false;
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    (window.navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

export function initPwa(): void {
  if (initialized || typeof window === 'undefined') return;
  initialized = true;
  installed = detectStandalone();

  window.addEventListener('beforeinstallprompt', (event: BeforeInstallPromptEvent) => {
    event.preventDefault();
    deferredPrompt = event;
    notify();
  });

  window.addEventListener('appinstalled', () => {
    installed = true;
    deferredPrompt = null;
    notify();
  });

  const standaloneQuery = window.matchMedia('(display-mode: standalone)');
  standaloneQuery.addEventListener('change', (event: MediaQueryListEvent) => {
    if (event.matches) {
      installed = true;
      deferredPrompt = null;
      notify();
    }
  });

  if ('serviceWorker' in navigator) {
    registerSW({
      immediate: true,
      onRegisteredSW() {
        swReady = true;
        notify();
      },
      onRegisterError() {
        // Registration may be blocked in restricted sandboxed previews
      }
    });
  }
}

export function subscribePwaState(listener: Listener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function getPwaSnapshot() {
  return {
    canPromptInstall: deferredPrompt !== null,
    isInstalled: installed,
    swReady
  };
}

export async function triggerNativeInstall(): Promise<'accepted' | 'dismissed' | 'manual'> {
  if (!deferredPrompt) {
    return 'manual';
  }
  await deferredPrompt.prompt();
  const { outcome } = await deferredPrompt.userChoice;
  if (outcome === 'accepted') {
    installed = true;
  }
  deferredPrompt = null;
  notify();
  return outcome;
}
