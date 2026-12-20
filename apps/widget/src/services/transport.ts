export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  createdAt: number;
}

/**
 * Transport boundary between the widget UI and the HW Chatbot public API.
 * The real streaming HTTP transport is implemented in Phase 6; keeping the
 * interface here lets the UI stay independent of the wire protocol.
 */
export interface WidgetTransport {
  send(message: string, history: ChatMessage[]): Promise<string>;
}
