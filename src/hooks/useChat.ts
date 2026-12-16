import { useState, useCallback, useRef } from 'react';
import type { Message } from '../types';

const API_URL = '/ai/chat';
const SESSION_STORAGE_KEY = 'ai-chat-session-id';

function loadSessionId(): string | null {
  try {
    return window.localStorage.getItem(SESSION_STORAGE_KEY);
  } catch {
    return null;
  }
}

function saveSessionId(sessionId: string) {
  try {
    window.localStorage.setItem(SESSION_STORAGE_KEY, sessionId);
  } catch {
    // 忽略存储不可用（如隐私模式）
  }
}

function generateId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

export function useChat() {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: generateId(),
      content: '你好！我是小团团，有什么可以帮你的吗？',
      sender: 'bot',
      timestamp: Date.now(),
    },
  ]);
  const [isTyping, setIsTyping] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const sessionIdRef = useRef<string | null>(loadSessionId());

  const sendMessage = useCallback(async (content: string) => {
    const trimmed = content.trim();
    if (!trimmed) return;

    // 取消上一次未完成的请求
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setError(null);

    const userMessage: Message = {
      id: generateId(),
      content: trimmed,
      sender: 'user',
      timestamp: Date.now(),
    };

    const botId = generateId();
    const botMessage: Message = {
      id: botId,
      content: '',
      sender: 'bot',
      timestamp: Date.now(),
    };

    setMessages((prev) => [...prev, userMessage, botMessage]);
    setIsTyping(true);

    try {
      const params = new URLSearchParams({ prompt: trimmed });
      if (sessionIdRef.current) {
        params.set('sessionId', sessionIdRef.current);
      }
      const res = await fetch(`${API_URL}?${params.toString()}`, {
        method: 'POST',
        signal: controller.signal,
      });

      if (!res.ok) {
        throw new Error(`请求失败 (${res.status})`);
      }

      // 后端通过响应头返回本次会话 ID，后续请求携带它即可共享上下文记忆
      const returnedSessionId = res.headers.get('X-Session-Id');
      if (returnedSessionId) {
        sessionIdRef.current = returnedSessionId;
        saveSessionId(returnedSessionId);
      }

      const reader = res.body?.getReader();
      if (!reader) {
        throw new Error('浏览器不支持流式读取');
      }

      const decoder = new TextDecoder('utf-8');
      let accumulated = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        accumulated += decoder.decode(value, { stream: true });

        // 实时更新机器人消息内容
        setMessages((prev) =>
          prev.map((m) =>
            m.id === botId ? { ...m, content: accumulated } : m
          )
        );
      }

      if (!accumulated) {
        setMessages((prev) =>
          prev.map((m) =>
            m.id === botId ? { ...m, content: '（回复为空）' } : m
          )
        );
      }
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        // 被新请求取消，不显示错误
        return;
      }
      const msg = err instanceof Error ? err.message : '网络异常，请检查后端服务是否启动';
      setError(msg);
      setMessages((prev) =>
        prev.map((m) =>
          m.id === botId ? { ...m, content: `[请求失败] ${msg}` } : m
        )
      );
    } finally {
      setIsTyping(false);
      if (abortRef.current === controller) {
        abortRef.current = null;
      }
    }
  }, []);

  return { messages, isTyping, error, sendMessage };
}
