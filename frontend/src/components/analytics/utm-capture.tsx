"use client";

import { useEffect } from "react";
import { trackEvent } from "@/lib/analytics";
import { captureUtmFromUrl, utmEventProps } from "@/lib/utm";

/**
 * Guarda as UTMs do URL (primeiro clique, 30 dias).
 * Com `viewEvent`, envia também esse evento ao Vercel Analytics quando a página abre com UTMs.
 */
export function UtmCapture({ viewEvent }: { viewEvent?: string }) {
  useEffect(() => {
    const utm = captureUtmFromUrl();
    if (utm && viewEvent) trackEvent(viewEvent, utmEventProps(utm));
  }, [viewEvent]);

  return null;
}
