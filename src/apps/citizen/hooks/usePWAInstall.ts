import { useState, useEffect, useCallback } from 'react';
import {
  getPwaSnapshot,
  initPwa,
  subscribePwaState,
  triggerNativeInstall
} from '../../../pwa/registerPwa';

function detectIOS(): boolean {
  if (typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent;
  return (
    /iPad|iPhone|iPod/.test(ua) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
  );
}

function detectIframe(): boolean {
  try {
    return window.self !== window.top;
  } catch {
    return true;
  }
}

export function usePWAInstall() {
  const [snapshot, setSnapshot] = useState(getPwaSnapshot);
  const [isIOS] = useState<boolean>(detectIOS);
  const [isInIframe] = useState<boolean>(detectIframe);

  useEffect(() => {
    initPwa();
    setSnapshot(getPwaSnapshot());
    return subscribePwaState(() => {
      setSnapshot(getPwaSnapshot());
    });
  }, []);

  const promptInstall = useCallback(async () => {
    return triggerNativeInstall();
  }, []);

  return {
    canPromptInstall: snapshot.canPromptInstall,
    isInstalled: snapshot.isInstalled,
    swReady: snapshot.swReady,
    isIOS,
    isInIframe,
    promptInstall
  };
}
