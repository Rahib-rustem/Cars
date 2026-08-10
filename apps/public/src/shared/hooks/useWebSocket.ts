'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

export interface WebSocketMessage {
  type: string;
  data?: Record<string, unknown>;
  timestamp?: string;
}

export interface UseWebSocketOptions {
  /** Plain URL, or a provider called fresh on every connect attempt (including reconnects) —
   * needed when the URL embeds a single-use auth ticket that a stale reconnect can't reuse. */
  url: string | (() => Promise<string> | string);
  enabled?: boolean;
  reconnectInterval?: number;
  maxReconnectAttempts?: number;
  pingInterval?: number;
  onMessage?: (message: WebSocketMessage | string) => void;
  onError?: (error: Event) => void;
  onOpen?: () => void;
  onClose?: () => void;
}

export interface UseWebSocketReturn {
  isConnected: boolean;
  isConnecting: boolean;
  error: string | null;
  reconnectAttempt: number;
  send: (message: WebSocketMessage) => void;
  reconnect: () => void;
  disconnect: () => void;
}

const MAX_BACKOFF_MS = 30_000;

export function useWebSocket({
  url,
  enabled = true,
  reconnectInterval = 3_000,
  maxReconnectAttempts = 10,
  pingInterval = 30_000,
  onMessage,
  onError,
  onOpen,
  onClose,
}: UseWebSocketOptions): UseWebSocketReturn {
  const [isConnected, setIsConnected] = useState(false);
  const [isConnecting, setIsConnecting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [reconnectAttempt, setReconnectAttempt] = useState(0);

  const wsRef = useRef<WebSocket | null>(null);
  const reconnectTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pingTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const reconnectCountRef = useRef(0);
  const shouldReconnectRef = useRef(true);
  const enabledRef = useRef(enabled);
  const urlRef = useRef(url);
  const optionsRef = useRef({ onMessage, onError, onOpen, onClose });
  // Guards against a slow-resolving URL fetch from a stale connect() call landing after a
  // newer one already started (e.g. two reconnect attempts racing).
  const connectTokenRef = useRef(0);

  enabledRef.current = enabled;
  urlRef.current = url;
  optionsRef.current = { onMessage, onError, onOpen, onClose };

  const clearTimers = useCallback(() => {
    if (reconnectTimerRef.current) {
      clearTimeout(reconnectTimerRef.current);
      reconnectTimerRef.current = null;
    }
    if (pingTimerRef.current) {
      clearInterval(pingTimerRef.current);
      pingTimerRef.current = null;
    }
  }, []);

  const send = useCallback((message: WebSocketMessage) => {
    const ws = wsRef.current;
    if (ws?.readyState !== WebSocket.OPEN) return;
    ws.send(JSON.stringify({ ...message, timestamp: new Date().toISOString() }));
  }, []);

  const connect = useCallback(async () => {
    if (!enabledRef.current) return;
    const existing = wsRef.current;
    if (existing?.readyState === WebSocket.OPEN || existing?.readyState === WebSocket.CONNECTING) {
      return;
    }

    const token = ++connectTokenRef.current;
    setIsConnecting(true);
    setError(null);

    let resolvedUrl: string;
    try {
      resolvedUrl = typeof urlRef.current === 'function' ? await urlRef.current() : urlRef.current;
    } catch (err) {
      console.error('[useWebSocket] URL provider threw, cannot connect:', err);
      resolvedUrl = '';
    }

    // Something else (a newer connect(), a disable, an unmount) moved on while we awaited.
    if (token !== connectTokenRef.current || !enabledRef.current) {
      console.warn('[useWebSocket] connect() superseded/disabled during URL resolution, skipping');
      return;
    }
    if (!resolvedUrl) {
      console.warn('[useWebSocket] URL provider returned empty string, cannot connect');
      setIsConnecting(false);
      return;
    }

    const ws = new WebSocket(resolvedUrl);
    wsRef.current = ws;

    ws.onopen = () => {
      reconnectCountRef.current = 0;
      setReconnectAttempt(0);
      setIsConnected(true);
      setIsConnecting(false);
      setError(null);
      optionsRef.current.onOpen?.();

      pingTimerRef.current = setInterval(() => {
        send({ type: 'ping', data: {} });
      }, pingInterval);
    };

    ws.onmessage = (event) => {
      const payload = event.data as string;
      if (payload === 'pong') return;

      try {
        const parsed = JSON.parse(payload) as WebSocketMessage;
        optionsRef.current.onMessage?.(parsed);
      } catch {
        optionsRef.current.onMessage?.(payload);
      }
    };

    ws.onerror = (event) => {
      setIsConnecting(false);
      optionsRef.current.onError?.(event);
    };

    ws.onclose = (event) => {
      clearTimers();
      setIsConnected(false);
      setIsConnecting(false);
      wsRef.current = null;
      optionsRef.current.onClose?.();

      if (
        !shouldReconnectRef.current ||
        !enabledRef.current ||
        event.code === 1000 ||
        reconnectCountRef.current >= maxReconnectAttempts
      ) {
        if (reconnectCountRef.current >= maxReconnectAttempts) {
          setError('websocket.max_reconnect');
        }
        return;
      }

      const delay = Math.min(
        reconnectInterval * Math.pow(1.5, reconnectCountRef.current),
        MAX_BACKOFF_MS,
      );
      reconnectCountRef.current += 1;
      setReconnectAttempt(reconnectCountRef.current);
      reconnectTimerRef.current = setTimeout(connect, delay);
    };
    // url intentionally omitted — connect() always reads the latest value via urlRef so a
    // reconnect (which reuses this same closure) resolves a fresh URL, not a stale one.
  }, [reconnectInterval, maxReconnectAttempts, pingInterval, send, clearTimers]);

  const disconnect = useCallback(() => {
    shouldReconnectRef.current = false;
    clearTimers();
    wsRef.current?.close(1000, 'Client disconnect');
    wsRef.current = null;
    setIsConnected(false);
    setIsConnecting(false);
  }, [clearTimers]);

  const reconnect = useCallback(() => {
    shouldReconnectRef.current = true;
    reconnectCountRef.current = 0;
    setReconnectAttempt(0);
    setError(null);
    wsRef.current?.close();
    connect();
  }, [connect]);

  useEffect(() => {
    shouldReconnectRef.current = true;
    if (enabled) {
      connect();
    } else {
      disconnect();
    }
    return () => {
      shouldReconnectRef.current = false;
      clearTimers();
      wsRef.current?.close();
      wsRef.current = null;
    };
    // url intentionally omitted — see connect()'s definition.
  }, [enabled, connect, disconnect, clearTimers]);

  return { isConnected, isConnecting, error, reconnectAttempt, send, reconnect, disconnect };
}
