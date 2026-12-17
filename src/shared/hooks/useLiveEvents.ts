import { useEffect, useRef, useState } from 'react';
type Handlers = {
  enabled?: boolean;
  onChange?: (event: MessageEvent) => void;
  onPresence?: (event: MessageEvent) => void;
  onReconnect?: () => void;
};
export function useLiveEvents(url: string, handlers: Handlers) {
  const callbacks = useRef(handlers);
  callbacks.current = handlers;
  const [status, setStatus] = useState<'connecting' | 'connected' | 'reconnecting'>('connecting');
  const enabled = handlers.enabled !== false;
  useEffect(() => {
    if (!enabled) return;
    let connected = false,
      interrupted = false;
    setStatus('connecting');
    const source = new EventSource(url);
    const ready = () => {
      const reconnect = connected && interrupted;
      connected = true;
      interrupted = false;
      setStatus('connected');
      if (reconnect) callbacks.current.onReconnect?.();
    };
    source.addEventListener('open', ready);
    source.addEventListener('connected', ready);
    source.addEventListener('error', () => {
      interrupted = true;
      setStatus('reconnecting');
    });
    source.addEventListener('change', (event) =>
      callbacks.current.onChange?.(event as MessageEvent),
    );
    source.addEventListener('presence', (event) =>
      callbacks.current.onPresence?.(event as MessageEvent),
    );
    return () => source.close();
  }, [url, enabled]);
  return status;
}
export const liveStatusText = {
  connecting: 'Connecting live updates…',
  connected: 'Live updates connected',
  reconnecting: 'Reconnecting live updates…',
};
