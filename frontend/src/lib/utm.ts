/**
 * Captura de UTMs com atribuição ao primeiro clique.
 *
 * As UTMs do link (ex.: anúncio Meta, bio do Instagram) ficam guardadas no
 * localStorage durante 30 dias. Se a pessoa voltar mais tarde por outro link,
 * mantém-se a origem do primeiro clique até expirar ou até concluir o registo.
 */

export const UTM_KEYS = ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term"] as const;
export type UtmKey = (typeof UTM_KEYS)[number];
export type UtmParams = Partial<Record<UtmKey, string>>;

const STORAGE_KEY = "mw_first_touch_utm";
const TTL_MS = 30 * 24 * 60 * 60 * 1000;
const MAX_LEN = 150;

type StoredUtm = { params: UtmParams; captured_at: number; landing_path: string };

function clean(value: string | null): string | undefined {
  if (!value) return undefined;
  const v = value.trim().toLowerCase().slice(0, MAX_LEN);
  return v.length ? v : undefined;
}

/** Lê as UTMs presentes num query string. Devolve null se não houver nenhuma. */
export function parseUtmParams(search: string | URLSearchParams): UtmParams | null {
  const params = typeof search === "string" ? new URLSearchParams(search) : search;
  const out: UtmParams = {};
  for (const key of UTM_KEYS) {
    const v = clean(params.get(key));
    if (v) out[key] = v;
  }
  return Object.keys(out).length ? out : null;
}

function read(): StoredUtm | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const data = JSON.parse(raw) as StoredUtm;
    if (!data?.params || typeof data.captured_at !== "number") return null;
    if (Date.now() - data.captured_at > TTL_MS) {
      window.localStorage.removeItem(STORAGE_KEY);
      return null;
    }
    return data;
  } catch {
    return null;
  }
}

/**
 * Guarda as UTMs do URL actual se ainda não houver um primeiro clique válido.
 * Devolve as UTMs encontradas no URL (ou null), para quem quiser enviar eventos.
 */
export function captureUtmFromUrl(): UtmParams | null {
  if (typeof window === "undefined") return null;
  const fromUrl = parseUtmParams(window.location.search);
  if (!fromUrl) return null;
  if (!read()) {
    try {
      const data: StoredUtm = {
        params: fromUrl,
        captured_at: Date.now(),
        landing_path: window.location.pathname,
      };
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch {
      // localStorage indisponível (modo privado, etc.): seguimos só com o URL.
    }
  }
  return fromUrl;
}

/** UTMs a atribuir ao registo: primeiro clique guardado, ou as do URL actual. */
export function getAttributionUtm(): UtmParams {
  const stored = read();
  if (stored) return stored.params;
  if (typeof window === "undefined") return {};
  return parseUtmParams(window.location.search) ?? {};
}

/** Limpa a atribuição depois de um registo concluído. */
export function clearStoredUtm() {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // ignorar
  }
}

/** Propriedades para eventos do Vercel Analytics (valores em falta ficam "(none)"). */
export function utmEventProps(params: UtmParams): Record<UtmKey, string> {
  return UTM_KEYS.reduce(
    (acc, key) => ({ ...acc, [key]: params[key] ?? "(none)" }),
    {} as Record<UtmKey, string>,
  );
}
