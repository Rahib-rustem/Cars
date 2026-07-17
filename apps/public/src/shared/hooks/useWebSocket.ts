'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

export interface WebSocketMessage {
  type: string;
  data?: Record<string, unknown>;
  timestamp?: string;
}

export interface UseWebSocketOptions {
  url: string;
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
  const optionsRef = useRef({ onMessage, onError, onOpen, onClose });

  enabledRef.current = enabled;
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

  const connect = useCallback(() => {
    if (!enabledRef.current || !url) return;
    const existing = wsRef.current;
    if (existing?.readyState === WebSocket.OPEN || existing?.readyState === WebSocket.CONNECTING) {
      return;
    }

    setIsConnecting(true);
    setError(null);

    const ws = new WebSocket(url);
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
  }, [url, reconnectInterval, maxReconnectAttempts, pingInterval, send, clearTimers]);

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
    if (enabled && url) {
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
  }, [enabled, url, connect, disconnect, clearTimers]);

  return { isConnected, isConnecting, error, reconnectAttempt, send, reconnect, disconnect };
}
