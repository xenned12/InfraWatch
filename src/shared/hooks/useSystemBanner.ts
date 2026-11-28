import { useState, useRef, useCallback, useEffect } from 'react';
import { SystemBannerMessage } from '../types';

export function useSystemBanner(autoDismissMs: number = 5000) {
  const [banner, setBanner] = useState<SystemBannerMessage | null>(null);
  const timerRef = useRef<number | null>(null);

  const dismissBanner = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    setBanner(null);
  }, []);

  const triggerBanner = useCallback(
    (type: SystemBannerMessage['type'], message: string) => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
      setBanner({ type, message });
      timerRef.current = window.setTimeout(() => {
        setBanner(null);
        timerRef.current = null;
      }, autoDismissMs);
    },
    [autoDismissMs]
  );

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  return {
    banner,
    triggerBanner,
    dismissBanner
  };
}
