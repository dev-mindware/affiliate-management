import { track } from "@vercel/analytics";

type VaWindow = Window & { va?: (...params: unknown[]) => void; vaq?: unknown[][] };

/**
 * Envia um evento personalizado ao Vercel Analytics sem o perder se o script ainda não arrancou.
 *
 * O `track()` só chama `window.va`, que o <Analytics /> do layout cria no seu efeito. Os efeitos
 * das páginas correm antes desse, por isso criamos a mesma fila que a biblioteca usa (`window.vaq`);
 * o script do Vercel processa-a quando carrega.
 */
export function trackEvent(name: string, properties?: Record<string, string | number | boolean | null>) {
  if (typeof window === "undefined") return;
  const w = window as VaWindow;
  if (!w.va) {
    w.va = (...params: unknown[]) => {
      (w.vaq ??= []).push(params);
    };
  }
  track(name, properties);
}
