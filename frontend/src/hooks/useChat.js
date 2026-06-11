import { useState, useCallback } from 'react';

const API_BASE = 'http://localhost:8000';

function getSessionId() {
  return localStorage.getItem('session_id');
}

function authHeaders() {
  const sid = getSessionId();
  return sid ? { 'X-Session-ID': sid } : {};
}

export function useChat() {
  const [messages, setMessages] = useState([]);
  const [isLoading, setIsLoading] = useState(false);

  const sendMessage = useCallback(async (text) => {
    if (!text.trim() || isLoading) return;

    const completedMessages = messages.filter((m) => !m.loading);

    const apiMessages = [
      ...completedMessages.map((m) => ({ role: m.role, content: m.text })),
      { role: 'user', content: text },
    ];

    const userMsgId = `user_${Date.now()}`;
    const aiMsgId = `ai_${Date.now() + 1}`;

    setMessages((prev) => [
      ...prev.filter((m) => !m.loading),
      { id: userMsgId, role: 'user', text },
      { id: aiMsgId, role: 'assistant', text: '', tools: [], loading: true },
    ]);
    setIsLoading(true);

    try {
      const response = await fetch(`${API_BASE}/chat`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...authHeaders(),
        },
        body: JSON.stringify({ messages: apiMessages }),
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });

        // SSE events are separated by double newline
        const rawEvents = buffer.split('\n\n');
        buffer = rawEvents.pop();

        for (const rawEvent of rawEvents) {
          if (!rawEvent.trim()) continue;

          const lines = rawEvent.split('\n');
          let eventType = '';
          let data = null;

          for (const line of lines) {
            if (line.startsWith('event: ')) {
              eventType = line.slice(7).trim();
            } else if (line.startsWith('data: ')) {
              try {
                data = JSON.parse(line.slice(6));
              } catch {
                // ignore malformed data
              }
            }
          }

          if (!eventType || data === null) continue;

          if (eventType === 'tool') {
            setMessages((prev) =>
              prev.map((m) =>
                m.id === aiMsgId
                  ? { ...m, tools: [...m.tools, { ...data, done: false }] }
                  : m
              )
            );
          } else if (eventType === 'tool_done') {
            setMessages((prev) =>
              prev.map((m) =>
                m.id === aiMsgId
                  ? {
                      ...m,
                      tools: m.tools.map((t) =>
                        t.id === data.id ? { ...t, done: true } : t
                      ),
                    }
                  : m
              )
            );
          } else if (eventType === 'text') {
            setMessages((prev) =>
              prev.map((m) =>
                m.id === aiMsgId
                  ? { ...m, text: (m.text || '') + data.content }
                  : m
              )
            );
          } else if (eventType === 'done') {
            setMessages((prev) =>
              prev.map((m) =>
                m.id === aiMsgId ? { ...m, loading: false } : m
              )
            );
            setIsLoading(false);
          } else if (eventType === 'error') {
            setMessages((prev) =>
              prev.map((m) =>
                m.id === aiMsgId
                  ? {
                      ...m,
                      text: `Something went wrong: ${data.message}`,
                      loading: false,
                    }
                  : m
              )
            );
            setIsLoading(false);
          }
        }
      }
    } catch (err) {
      setMessages((prev) =>
        prev.map((m) =>
          m.id === aiMsgId
            ? { ...m, text: `Connection error: ${err.message}`, loading: false }
            : m
        )
      );
    } finally {
      setIsLoading(false);
    }
  }, [messages, isLoading]);

  return { messages, isLoading, sendMessage };
}

export { API_BASE, authHeaders };
