import { createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { WidgetApp } from "../components/WidgetApp";
import { resolveWidgetOptions, type WidgetOptions } from "../lib/config";
import type { WidgetTransport } from "../services/transport";
import widgetStyles from "../styles/widget.css?inline";

export interface MountConfig {
  transport?: WidgetTransport;
}

export interface WidgetInstance {
  unmount(): void;
}

const HOST_ATTRIBUTE = "data-hw-chatbot-host";

let activeHost: HTMLElement | null = null;
let activeRoot: Root | null = null;

/**
 * Mounts the HW Chatbot widget into a Shadow DOM host on the current page.
 * Returns a handle that removes the widget and its styles entirely.
 */
export function mountWidget(options: WidgetOptions, config: MountConfig = {}): WidgetInstance {
  if (typeof document === "undefined") {
    throw new Error("mountWidget can only run in a browser.");
  }

  if (activeRoot && activeHost) {
    activeRoot.unmount();
    activeHost.remove();
  }

  const host = document.createElement("div");
  host.setAttribute(HOST_ATTRIBUTE, options.widgetId);
  document.body.appendChild(host);

  const shadow = host.attachShadow({ mode: "open" });
  const styleElement = document.createElement("style");
  styleElement.textContent = widgetStyles;
  shadow.appendChild(styleElement);

  const mountPoint = document.createElement("div");
  shadow.appendChild(mountPoint);

  const root = createRoot(mountPoint);
  root.render(
    createElement(WidgetApp, {
      options: resolveWidgetOptions(options),
      transport: config.transport,
    }),
  );

  activeHost = host;
  activeRoot = root;

  return {
    unmount() {
      root.unmount();
      host.remove();
      if (activeRoot === root) {
        activeRoot = null;
        activeHost = null;
      }
    },
  };
}

export { WidgetApp } from "../components/WidgetApp";
export type { WidgetOptions } from "../lib/config";
export type { ChatMessage, WidgetTransport } from "../services/transport";
