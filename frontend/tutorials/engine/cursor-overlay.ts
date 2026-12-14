import type { Locator, Page } from "@playwright/test";

const OVERLAY_SCRIPT = `
(() => {
  function mountOverlay() {
    if (document.getElementById("__ms_tut_style")) return;
    var style = document.createElement("style");
    style.id = "__ms_tut_style";
    style.textContent = \`
      nextjs-portal, nextjs-portal *, [data-nextjs-dev-overlay], #__next-build-watcher, [data-next-badge-root] {
        display: none !important;
        visibility: hidden !important;
        opacity: 0 !important;
        pointer-events: none !important;
      }
      #__ms_tut_cursor {
        position: fixed;
        top: 0;
        left: 0;
        width: 28px;
        height: 28px;
        z-index: 2147483647;
        pointer-events: none;
        transform: translate3d(960px, 540px, 0);
        filter: drop-shadow(0 3px 6px rgba(15, 23, 42, 0.35));
        transition: transform 0.14s cubic-bezier(0.22, 1, 0.36, 1);
      }
      .__ms_tut_ripple {
        position: fixed;
        width: 44px;
        height: 44px;
        margin-left: -22px;
        margin-top: -22px;
        border-radius: 9999px;
        border: 3px solid #9956F6;
        background: rgba(153, 86, 246, 0.18);
        z-index: 2147483646;
        pointer-events: none;
        animation: __ms_tut_ripple_anim 520ms cubic-bezier(0.16, 1, 0.3, 1) forwards;
      }
      @keyframes __ms_tut_ripple_anim {
        0% { transform: scale(0.35); opacity: 0.95; }
        100% { transform: scale(1.65); opacity: 0; }
      }
      #__ms_tut_highlight {
        position: fixed;
        z-index: 2147483645;
        pointer-events: none;
        border: 2.5px solid #9956F6;
        border-radius: 8px;
        background: rgba(153, 86, 246, 0.06);
        box-shadow: 0 0 0 4px rgba(153, 86, 246, 0.15);
        transition: all 240ms cubic-bezier(0.16, 1, 0.3, 1);
        opacity: 0;
      }
    \`;
    (document.head || document.documentElement).appendChild(style);

    var cursor = document.createElement("div");
    cursor.id = "__ms_tut_cursor";
    cursor.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 28 28" fill="none"><path d="M5.5 3.2L22.2 14.3L14.4 15.8L10.6 23.1L5.5 3.2Z" fill="#0F172A" stroke="#FFFFFF" stroke-width="2.2" stroke-linejoin="round"/></svg>';

    var hl = document.createElement("div");
    hl.id = "__ms_tut_highlight";

    var root = document.body || document.documentElement;
    root.appendChild(hl);
    root.appendChild(cursor);

    function stripNextDevBadge() {
      var portals = document.querySelectorAll("nextjs-portal, [data-nextjs-dev-overlay], #__next-build-watcher");
      for (var j = 0; j < portals.length; j++) {
        portals[j].style.setProperty("display", "none", "important");
      }
    }
    stripNextDevBadge();
    setInterval(stripNextDevBadge, 400);

    var state = { x: 960, y: 540 };
    window.__msTut = {
      state: state,
      setPos: function(x, y) {
        state.x = x;
        state.y = y;
        var el = document.getElementById("__ms_tut_cursor");
        if (el) el.style.transform = "translate3d(" + Math.round(x) + "px, " + Math.round(y) + "px, 0)";
      },
      ripple: function(x, y) {
        var r = document.createElement("div");
        r.className = "__ms_tut_ripple";
        r.style.left = Math.round(x) + "px";
        r.style.top = Math.round(y) + "px";
        (document.body || document.documentElement).appendChild(r);
        setTimeout(function() { r.remove(); }, 560);
      },
      highlightRect: function(rect) {
        var el = document.getElementById("__ms_tut_highlight");
        if (!el) return;
        if (!rect) { el.style.opacity = "0"; return; }
        var pad = 6;
        el.style.left = Math.max(0, rect.x - pad) + "px";
        el.style.top = Math.max(0, rect.y - pad) + "px";
        el.style.width = (rect.width + pad * 2) + "px";
        el.style.height = (rect.height + pad * 2) + "px";
        el.style.opacity = "1";
      }
    };
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", mountOverlay, { once: true });
  } else {
    mountOverlay();
  }
})();
`;

const PRIVACY_SHIELD_SCRIPT = `
(() => {
  function mountPrivacyShield() {
    if (document.getElementById("__ms_privacy_style")) return;
    var style = document.createElement("style");
    style.id = "__ms_privacy_style";
    style.textContent = \`
      #__ms_tut_demo_pill {
        position: fixed;
        top: 10px;
        left: 50%;
        transform: translateX(-50%);
        z-index: 2147483640;
        pointer-events: none;
        display: inline-flex;
        align-items: center;
        gap: 8px;
        padding: 5px 14px;
        border-radius: 9999px;
        background: rgba(252, 252, 252, 0.96);
        border: 1px solid rgba(153, 86, 246, 0.35);
        box-shadow: 0 4px 14px rgba(24, 24, 27, 0.08);
        color: #5B21B6;
        font-family: "Outfit", "Segoe UI", system-ui, sans-serif;
        font-size: 12px;
        font-weight: 600;
        letter-spacing: 0.06em;
        text-transform: uppercase;
      }
      #__ms_tut_demo_pill .dot {
        width: 7px;
        height: 7px;
        border-radius: 9999px;
        background: #9956F6;
      }
      .__ms_pii_blur {
        filter: blur(6.5px) !important;
        -webkit-filter: blur(6.5px) !important;
        user-select: none !important;
      }
      .__ms_pii_input_blur {
        filter: blur(5.5px) !important;
        -webkit-filter: blur(5.5px) !important;
      }
    \`;
    (document.head || document.documentElement).appendChild(style);

    var pill = document.createElement("div");
    pill.id = "__ms_tut_demo_pill";
    pill.innerHTML = '<span class="dot"></span><span>Ambiente de Demonstração · Dados Fictícios</span>';
    (document.body || document.documentElement).appendChild(pill);

    var LABEL_PII_RE = /(iban|conta\\s*banc|telefone|telem[óo]vel|e-?mail|correio|\\bnif\\b|c[óo]digo\\s*de\\s*afiliado)/i;
    var TEXT_PII_RE = /(AO\\d{2}[.\\s]?\\d{4}[.\\s]?\\d{4}|(\\+?244[\\s-]?)?9\\d{2}[\\s-]?\\d{3}[\\s-]?\\d{3}|[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\\.[A-Za-z]{2,}|\\b54\\d{8}\\b|\\bMWD-AO-\\d{4}\\b)/i;

    function scanPii() {
      try {
        var inputs = document.querySelectorAll("input");
        for (var i = 0; i < inputs.length; i++) {
          var inp = inputs[i];
          var type = (inp.getAttribute("type") || "text").toLowerCase();
          var ph = inp.getAttribute("placeholder") || "";
          if (type === "search" || type === "file" || type === "checkbox" || type === "radio" || type === "number" || /pesquisar/i.test(ph)) {
            continue;
          }
          var shouldBlur = type === "email" || type === "tel" || LABEL_PII_RE.test(ph);
          if (!shouldBlur) {
            var p = inp.parentElement;
            for (var depth = 0; depth < 3 && p; depth++) {
              var lbl = p.querySelector("label");
              if (lbl && LABEL_PII_RE.test(lbl.textContent || "")) {
                shouldBlur = true;
                break;
              }
              p = p.parentElement;
            }
          }
          if (shouldBlur && (inp.value || "").trim().length > 0) {
            inp.classList.add("__ms_pii_input_blur");
          } else {
            inp.classList.remove("__ms_pii_input_blur");
          }
        }

        var nodes = document.querySelectorAll("td, td *, main span, main p, main dd, main code, [role='dialog'] span, [role='dialog'] p");
        for (var j = 0; j < nodes.length; j++) {
          var el = nodes[j];
          if (el.id === "__ms_tut_demo_pill" || el.closest("#__ms_tut_demo_pill")) continue;
          if (el.tagName === "BUTTON" || el.closest("button") || el.querySelector("input, button, table, label")) continue;
          if (el.children.length > 0 && el.tagName !== "TD") continue;
          var txt = (el.textContent || "").trim();
          if (!txt || txt.length > 140) continue;
          if (TEXT_PII_RE.test(txt)) {
            el.classList.add("__ms_pii_blur");
          }
        }
      } catch (e) {}
    }

    scanPii();
    var obs = new MutationObserver(scanPii);
    obs.observe(document.documentElement, { childList: true, subtree: true, characterData: true });
    document.addEventListener("input", scanPii, true);
    setInterval(scanPii, 200);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", mountPrivacyShield, { once: true });
  } else {
    mountPrivacyShield();
  }
})();
`;

export async function installTutorialOverlay(page: Page, opts?: { privacyShield?: boolean }): Promise<void> {
  await page.addInitScript({ content: OVERLAY_SCRIPT });
  if (opts?.privacyShield) {
    await page.addInitScript({ content: PRIVACY_SHIELD_SCRIPT });
  }
}

export async function smoothMoveToPoint(page: Page, targetX: number, targetY: number, durationMs = 180): Promise<void> {
  const start = await page
    .evaluate(() => {
      const api = (window as unknown as { __msTut?: { state: { x: number; y: number } } }).__msTut;
      return api ? { ...api.state } : { x: 960, y: 540 };
    })
    .catch(() => ({ x: 960, y: 540 }));

  const steps = Math.max(4, Math.min(6, Math.round(durationMs / 35)));
  for (let i = 1; i <= steps; i++) {
    const t = i / steps;
    const ease = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
    const x = start.x + (targetX - start.x) * ease;
    const y = start.y + (targetY - start.y) * ease;
    await page.mouse.move(x, y);
    await page
      .evaluate(([px, py]) => {
        const api = (window as unknown as { __msTut?: { setPos: (a: number, b: number) => void } }).__msTut;
        api?.setPos(px, py);
      }, [x, y] as [number, number])
      .catch(() => {});
    await page.waitForTimeout(24);
  }
}

export async function visualClickLocator(page: Page, locator: Locator, opts?: { offsetY?: number; timeout?: number }): Promise<void> {
  await locator.waitFor({ state: "visible", timeout: opts?.timeout ?? 15_000 });
  await locator.scrollIntoViewIfNeeded().catch(() => {});
  const box = await locator.boundingBox();
  if (box) {
    const cx = box.x + box.width / 2;
    const cy = box.y + box.height / 2 + (opts?.offsetY ?? 0);
    await smoothMoveToPoint(page, cx, cy, 180);
    await page
      .evaluate(([px, py]) => {
        const api = (window as unknown as { __msTut?: { ripple: (a: number, b: number) => void } }).__msTut;
        api?.ripple(px, py);
      }, [cx, cy] as [number, number])
      .catch(() => {});
    await page.waitForTimeout(60);
  }
  await locator.click({ timeout: opts?.timeout ?? 8_000 });
}

export async function highlightLocator(
  page: Page,
  locator: Locator,
  opts?: { timeout?: number; skipMove?: boolean; durationMs?: number },
): Promise<void> {
  await locator.waitFor({ state: "visible", timeout: opts?.timeout ?? 15_000 });
  await locator.scrollIntoViewIfNeeded().catch(() => {});
  const box = await locator.boundingBox();
  if (!box) return;
  if (!opts?.skipMove) {
    await smoothMoveToPoint(page, box.x + box.width / 2, box.y + box.height / 2, 160);
  }
  await page
    .evaluate((rect) => {
      const api = (window as unknown as { __msTut?: { highlightRect: (r: unknown) => void } }).__msTut;
      api?.highlightRect(rect);
    }, box)
    .catch(() => {});
}

export async function clearHighlight(page: Page): Promise<void> {
  await page
    .evaluate(() => {
      const api = (window as unknown as { __msTut?: { highlightRect: (r: null) => void } }).__msTut;
      api?.highlightRect(null);
    })
    .catch(() => {});
}
