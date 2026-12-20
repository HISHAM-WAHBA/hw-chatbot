import { useEffect, useRef, useState } from "react";
import { getDirection } from "@hw/shared";
import type { ResolvedWidgetOptions } from "../lib/config";
import type { ChatMessage, WidgetTransport } from "../services/transport";
import { ChatIcon, CloseIcon, SendIcon } from "./icons";

let messageSeq = 0;

function nextMessageId(): string {
  messageSeq += 1;
  return `hw-msg-${Date.now()}-${messageSeq}`;
}

function labels(locale: ResolvedWidgetOptions["locale"]) {
  return locale === "ar"
    ? { open: "افتح المحادثة", close: "إغلاق المحادثة", send: "إرسال الرسالة", online: "متصل" }
    : { open: "Open chat", close: "Close chat", send: "Send message", online: "Online" };
}

export function WidgetApp({
  options,
  transport,
}: {
  options: ResolvedWidgetOptions;
  transport?: WidgetTransport;
}) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState("");
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [pending, setPending] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  const direction = getDirection(options.locale);
  const online = transport !== undefined;
  const copy = labels(options.locale);

  useEffect(() => {
    if (!open) return;
    inputRef.current?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open]);

  useEffect(() => {
    const container = scrollRef.current;
    if (container) container.scrollTop = container.scrollHeight;
  }, [messages, pending, open]);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const text = draft.trim();
    if (!text || pending || !transport) return;

    const userMessage: ChatMessage = {
      id: nextMessageId(),
      role: "user",
      content: text,
      createdAt: Date.now(),
    };
    const history = [...messages, userMessage];
    setMessages(history);
    setDraft("");
    setPending(true);

    try {
      const reply = await transport.send(text, history);
      setMessages((current) => [
        ...current,
        { id: nextMessageId(), role: "assistant", content: reply, createdAt: Date.now() },
      ]);
    } catch {
      setMessages((current) => [
        ...current,
        {
          id: nextMessageId(),
          role: "assistant",
          content: options.copy.error,
          createdAt: Date.now(),
        },
      ]);
    } finally {
      setPending(false);
    }
  }

  return (
    <div
      className="hw-root"
      data-position={options.position}
      style={{ "--hw-primary": options.primaryColor } as React.CSSProperties}
    >
      {open && (
        <section className="hw-panel" role="dialog" aria-label={options.title} dir={direction}>
          <header className="hw-header">
            <span className="hw-avatar" aria-hidden>
              HW
            </span>
            <div className="hw-heading">
              <p className="hw-title">{options.title}</p>
              <p className="hw-status">
                <span className={online ? "hw-dot hw-dot--online" : "hw-dot"} aria-hidden />
                {online ? copy.online : options.copy.offline}
              </p>
            </div>
            <button
              type="button"
              className="hw-icon-button"
              onClick={() => setOpen(false)}
              aria-label={copy.close}
            >
              <CloseIcon />
            </button>
          </header>

          <div className="hw-messages" ref={scrollRef}>
            <div className="hw-bubble hw-bubble--assistant">{options.welcomeMessage}</div>
            {messages.map((message) => (
              <div key={message.id} className={`hw-bubble hw-bubble--${message.role}`}>
                {message.content}
              </div>
            ))}
            {pending && (
              <div className="hw-bubble hw-bubble--assistant hw-typing" aria-label="...">
                <span />
                <span />
                <span />
              </div>
            )}
            {messages.length === 0 && !pending && options.suggestedQuestions.length > 0 && (
              <div className="hw-suggestions">
                {options.suggestedQuestions.map((question) => (
                  <button
                    key={question}
                    type="button"
                    className="hw-suggestion"
                    onClick={() => {
                      setDraft(question);
                      inputRef.current?.focus();
                    }}
                  >
                    {question}
                  </button>
                ))}
              </div>
            )}
          </div>

          <form className="hw-composer" onSubmit={handleSubmit}>
            <input
              ref={inputRef}
              className="hw-input"
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              placeholder={online ? options.placeholder : options.copy.offline}
              aria-label={options.placeholder}
              disabled={!online || pending}
              maxLength={4000}
            />
            <button
              type="submit"
              className="hw-send"
              disabled={!online || pending || draft.trim().length === 0}
              aria-label={copy.send}
            >
              <SendIcon />
            </button>
          </form>
        </section>
      )}

      <button
        type="button"
        className="hw-launcher"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        aria-label={open ? copy.close : copy.open}
      >
        {open ? <CloseIcon /> : <ChatIcon />}
      </button>
    </div>
  );
}
