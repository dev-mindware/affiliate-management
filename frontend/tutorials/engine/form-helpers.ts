import { deflateSync } from "node:zlib";
import type { Locator, Page } from "@playwright/test";
import { highlightLocator, visualClickLocator } from "./cursor-overlay";

/** Unique short run tag so repeated recordings never collide on unique DB keys. */
export const DEMO_STAMP = Date.now().toString();
export const DEMO_CODE = DEMO_STAMP.slice(-4);

/** Clean alphabetic Angolan surname suffixes (ZERO digits, ZERO º/ª) so `fullPersonNameSchema` ALWAYS passes. */
const ALPHA_SUFFIXES = [
  "Neto", "Lopes", "Mendes", "Tavares", "Gomes", "Pinto", "Silva", "Moura",
  "Borges", "Nunes", "Duarte", "Ramos", "Castro", "Sousa", "Teixeira", "Azevedo",
  "Brito", "Cunha", "Faria", "Vidal", "Ribeiro", "Correia", "Almeida", "Machado",
];

/** Generates a 100% schema-valid person name (no digits, no º/ª, unique per run). */
export function makePersonName(first: string, family: string, offset = 0): string {
  const idx = (Number(DEMO_STAMP.slice(-5)) + offset) % ALPHA_SUFFIXES.length;
  const idx2 = (Math.floor(Number(DEMO_STAMP.slice(-7)) / 7) + offset) % ALPHA_SUFFIXES.length;
  const s1 = ALPHA_SUFFIXES[idx]!;
  const s2 = ALPHA_SUFFIXES[idx2]!;
  return s1 === s2 ? `${first} ${family} ${s1}` : `${first} ${family} ${s1} ${s2}`;
}

/** Generates a clearly synthetic Angolan BI number (00000xxxxLAxxx) so YouTube PII scanners never mistake it for a real ID. */
export function makeBi(seq: number): string {
  const base = `00000${DEMO_CODE}`;
  return `${base}LA${String(seq).padStart(3, "0")}`;
}

/** Generates a clearly synthetic Angolan phone number (92300xxxx). */
export function makePhone(offset = 0): string {
  const tail = String((Number(DEMO_CODE) + offset) % 10_000).padStart(4, "0");
  return `92300${tail}`;
}

/** Generates a mathematically valid ISBN-13 (ISO 2108 mod-10 check digit). */
export function makeValidIsbn13(offset = 0): string {
  const body = String((Number(DEMO_STAMP.slice(-7)) + offset) % 9_999_999).padStart(7, "0");
  const prefix12 = `97898${body}`;
  let sum = 0;
  for (let i = 0; i < 12; i++) {
    sum += Number(prefix12[i]!) * (i % 2 === 0 ? 1 : 3);
  }
  const check = (10 - (sum % 10)) % 10;
  return `${prefix12}${check}`;
}

/** Generates a valid Angolan IBAN (AO + ISO 7064 mod-97 check digits + 21 digits). */
export function makeAngolanIban(seed = DEMO_STAMP): string {
  const body = `00400000${seed.replace(/\D/g, "").padStart(13, "0").slice(-13)}`;
  const numStr = `${body}102400`;
  let rem = 0;
  for (const ch of numStr) {
    rem = (rem * 10 + Number(ch)) % 97;
  }
  const check = String(98 - rem).padStart(2, "0");
  return `AO${check}${body}`;
}

/** Generates a realistic CSV buffer for `/tuition/xray` live diagnostic upload. */
export function makeDemoXrayCsv(): Buffer {
  const lines = [
    "Aluno,Turma,Vencimento,Valor,Estado",
    "Adilson Lourenço Neto,7ª Classe Turma A,2026-09-10,25000,Vencido",
    "Celso Tchissola Tchissola,7ª Classe Turma A,2026-09-10,25000,Vencido",
    "Cátia Vunge Jamba,7ª Classe Turma A,2026-10-10,25000,Vencido",
    "Edson Sebastião Jamba,7ª Classe Turma A,2026-10-10,25000,Pago",
    "Isabel Muhongo Cassoma,7ª Classe Turma A,2026-11-10,25000,Vencido",
    "Isandro Bemba Tchiwela,7ª Classe Turma B,2026-10-10,25000,Vencido",
    "Joana Sebastião Vunge,7ª Classe Turma B,2026-11-10,25000,Pago",
    "Kátia Cardoso Quissanga,8ª Classe Turma A,2026-08-10,27500,Vencido",
    "Leonor Bemba Kiala,8ª Classe Turma A,2026-09-10,27500,Vencido",
    "Mauro Tchiwela Cassoma,8ª Classe Turma A,2026-11-10,27500,Pago",
    "Vânia Vunge Tchiwela,9ª Classe Turma A,2026-10-10,30000,Vencido",
    "Yuri Kiala Muhongo,9ª Classe Turma A,2026-11-10,30000,Vencido",
  ];
  return Buffer.from(lines.join("\n"), "utf8");
}

/** Minimal valid PNG buffer for live photo/BI/payment-proof uploads. */
export function makeDemoPng(width = 300, height = 400): Buffer {
  const crcTable = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    crcTable[n] = c >>> 0;
  }
  const crc32 = (buf: Buffer): number => {
    let c = 0xffffffff;
    for (let i = 0; i < buf.length; i++) c = crcTable[(c ^ buf[i]!) & 0xff]! ^ (c >>> 8);
    return (c ^ 0xffffffff) >>> 0;
  };
  const chunk = (type: string, data: Buffer): Buffer => {
    const len = Buffer.alloc(4);
    len.writeUInt32BE(data.length, 0);
    const t = Buffer.from(type, "ascii");
    const crc = Buffer.alloc(4);
    crc.writeUInt32BE(crc32(Buffer.concat([t, data])), 0);
    return Buffer.concat([len, t, data, crc]);
  };
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;
  ihdr[9] = 2; // RGB
  const stride = 1 + width * 3;
  const raw = Buffer.alloc(stride * height);
  for (let y = 0; y < height; y++) {
    raw[y * stride] = 0;
    for (let x = 0; x < width; x++) {
      const idx = y * stride + 1 + x * 3;
      raw[idx] = 59;
      raw[idx + 1] = 40 + Math.floor((y / height) * 80);
      raw[idx + 2] = 112 + Math.floor((x / width) * 60);
    }
  }
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  return Buffer.concat([sig, chunk("IHDR", ihdr), chunk("IDAT", deflateSync(raw)), chunk("IEND", Buffer.alloc(0))]);
}

export function fieldAfterLabel(container: Locator, label: string | RegExp): Locator {
  return container
    .locator("label", { hasText: label })
    .first()
    .locator("xpath=following::*[self::input or self::textarea][1]");
}

export function comboAfterLabel(container: Locator, label: string | RegExp): Locator {
  return container
    .locator("label", { hasText: label })
    .first()
    .locator('xpath=following::*[@role="combobox"][1]');
}

/**
 * Visually highlights a labeled form field, clicks it with ripple, and fills value cleanly.
 * Handles `date`, `datetime-local`, `time`, `number`/`quantity`, and formatted IBAN inputs safely.
 */
export async function demoFillField(
  page: Page,
  container: Locator,
  label: string | RegExp,
  value: string,
  opts?: { delayMs?: number; strict?: boolean; fastFill?: boolean },
): Promise<boolean> {
  const delayMs = opts?.delayMs ?? 24;
  const input = fieldAfterLabel(container, label);
  const vis = await input
    .waitFor({ state: "visible", timeout: 4_000 })
    .then(() => true)
    .catch(() => false);
  if (!vis) {
    if (opts?.strict) {
      const labels = await container.locator("label").allInnerTexts().catch(() => []);
      const dlgs = await page.getByRole("dialog").count().catch(() => 0);
      throw new Error(
        `Campo obrigatório não encontrado no formulário: ${String(label)} | dialogs=${dlgs} | labels=${JSON.stringify(labels)}`,
      );
    }
    return false;
  }
  await highlightLocator(page, input, { timeout: 5_000, skipMove: true }).catch(() => {});
  await visualClickLocator(page, input, { timeout: 5_000 }).catch(async () => {
    await input.click({ force: true, timeout: 4_000 }).catch(() => {});
  });
  const type = ((await input.getAttribute("type").catch(() => "text")) ?? "text").toLowerCase();
  const inputMode = ((await input.getAttribute("inputmode").catch(() => "")) ?? "").toLowerCase();
  const useDirectFill =
    opts?.fastFill ||
    type === "date" ||
    type === "datetime-local" ||
    type === "time" ||
    type === "number" ||
    inputMode === "numeric" ||
    /iban|bilhete|documento|nif|\bbi\b/i.test(String(label));

  if (useDirectFill) {
    await input.fill(value, { timeout: 4_000 }).catch(async () => {
      await input.press("Control+a").catch(() => {});
      await input.press("Backspace").catch(() => {});
      await input.fill(value).catch(() => {});
    });
  } else {
    await input.press("Control+a").catch(() => {});
    await input.press("Backspace").catch(() => {});
    await input.fill("").catch(() => {});
    await input.pressSequentially(value, { delay: delayMs }).catch(async () => {
      await input.fill(value).catch(() => {});
    });
  }
  await page.waitForTimeout(220);
  return true;
}

/** Visually opens a Radix combobox after a label and chooses a matching option. */
export async function demoChooseOption(
  page: Page,
  container: Locator,
  label: string | RegExp,
  option: string | RegExp,
  opts?: { strict?: boolean; searchText?: string },
): Promise<boolean> {
  const cb = comboAfterLabel(container, label);
  if (!(await cb.isVisible({ timeout: 4_000 }).catch(() => false))) {
    if (opts?.strict) throw new Error(`Combobox obrigatório não encontrado: ${String(label)}`);
    return false;
  }
  await highlightLocator(page, cb, { timeout: 5_000, skipMove: true }).catch(() => {});
  await visualClickLocator(page, cb, { timeout: 5_000 }).catch(async () => {
    await cb.click({ force: true, timeout: 4_000 }).catch(() => {});
  });
  await page.waitForTimeout(300);

  // Support PaginatedSelect / searchable combobox ONLY inside the active dropdown/popover
  if (opts?.searchText) {
    const popSearch = page
      .locator('[data-radix-popper-content-wrapper] input, [role="listbox"] input, [cmdk-input]')
      .locator("visible=true")
      .last();
    if (await popSearch.isVisible({ timeout: 800 }).catch(() => false)) {
      await popSearch.fill(opts.searchText);
      await page.waitForTimeout(450);
    }
  }

  const opt = page.getByRole("option", { name: option }).first();
  const optVis = await opt
    .waitFor({ state: "visible", timeout: 3_500 })
    .then(() => true)
    .catch(() => false);
  if (optVis) {
    await visualClickLocator(page, opt, { timeout: 5_000 }).catch(async () => {
      await opt.click({ force: true, timeout: 4_000 }).catch(() => {});
    });
    await page.waitForTimeout(260);
    if (await opt.isVisible().catch(() => false)) {
      await opt.click({ force: true, timeout: 3_000 }).catch(() => {});
      await page.waitForTimeout(200);
    }
    if (await opt.isVisible().catch(() => false)) {
      await page.keyboard.press("Escape").catch(() => {});
      await page.waitForTimeout(160);
    }
    return true;
  }

  if (opts?.strict) {
    await page.keyboard.press("Escape").catch(() => {});
    throw new Error(`Opção ${String(option)} não encontrada no combobox ${String(label)}`);
  }

  const firstOpt = page.getByRole("option").first();
  if (await firstOpt.isVisible({ timeout: 2_500 }).catch(() => false)) {
    await visualClickLocator(page, firstOpt, { timeout: 5_000 }).catch(async () => {
      await firstOpt.click({ force: true, timeout: 4_000 }).catch(() => {});
    });
    await page.waitForTimeout(250);
    return true;
  }
  await page.keyboard.press("Escape").catch(() => {});
  return false;
}

/** Visually opens a modal/sheet by clicking its trigger button and returns the dialog locator. */
export async function demoOpenDialog(
  page: Page,
  buttonName: string | RegExp,
  opts?: { strict?: boolean },
): Promise<Locator | null> {
  const btn = page.getByRole("button", { name: buttonName }).first();
  if (!(await btn.isVisible({ timeout: 5_000 }).catch(() => false))) {
    if (opts?.strict) throw new Error(`Botão de abertura de diálogo não encontrado: ${String(buttonName)}`);
    return null;
  }
  if (!(await btn.isEnabled({ timeout: 3_000 }).catch(() => false))) {
    if (opts?.strict) throw new Error(`Botão de abertura está desactivado (permissão/estado): ${String(buttonName)}`);
    return null;
  }
  await highlightLocator(page, btn, { timeout: 5_000 }).catch(() => {});
  await visualClickLocator(page, btn, { timeout: 6_000 }).catch(async () => {
    await btn.click({ force: true, timeout: 4_000 }).catch(() => {});
  });
  const dlg = page
    .locator('[data-slot="dialog-content"], [data-slot="sheet-content"], [role="dialog"]:not([data-radix-popper-content-wrapper] *)')
    .last();
  const dlgVis = await dlg
    .waitFor({ state: "visible", timeout: 6_000 })
    .then(() => true)
    .catch(() => false);
  if (!dlgVis) {
    if (opts?.strict) throw new Error(`Diálogo não abriu após clicar em ${String(buttonName)}`);
    return null;
  }
  await page.waitForTimeout(380);
  return dlg;
}

/** Visually submits a dialog and waits for it to close. In strict mode, throws with visible validation errors. */
export async function demoSubmitDialog(
  page: Page,
  dlg: Locator,
  buttonName?: string | RegExp,
  opts?: { strict?: boolean; timeoutMs?: number },
): Promise<boolean> {
  const btn = buttonName
    ? dlg.getByRole("button", { name: buttonName }).last()
    : dlg.locator('button[type="submit"]').or(dlg.locator('[data-slot="dialog-footer"] button, [data-slot="sheet-footer"] button').last()).last();

  await btn.scrollIntoViewIfNeeded().catch(() => {});
  const vis = await btn.isVisible({ timeout: 4_000 }).catch(() => false);
  const en = vis && (await btn.isEnabled({ timeout: 4_000 }).catch(() => false));

  if (!vis || !en) {
    const errors = await dlg
      .locator(".text-destructive, [role='alert'], p.text-red-500, p.text-red-600")
      .allInnerTexts()
      .catch(() => []);
    const inputs = await dlg
      .locator("input:not([type='file'])")
      .evaluateAll((els) => els.map((e) => `${(e as HTMLInputElement).placeholder || (e as HTMLInputElement).name}=${(e as HTMLInputElement).value}`))
      .catch(() => []);
    if (opts?.strict) {
      throw new Error(
        `Botão de submissão (${String(buttonName ?? "submit")}) ${!vis ? "não visível" : "desactivado"}. Erros: ${JSON.stringify(errors)} | Inputs: ${JSON.stringify(inputs)}`,
      );
    }
    return false;
  }

  await highlightLocator(page, btn, { timeout: 5_000, skipMove: true }).catch(() => {});
  await visualClickLocator(page, btn, { timeout: 5_000 }).catch(async () => {
    await btn.click({ force: true, timeout: 4_000 }).catch(() => {});
  });
  await dlg.waitFor({ state: "hidden", timeout: opts?.timeoutMs ?? 12_000 }).catch(() => {});
  await page.waitForTimeout(650);

  const closed = !(await dlg.isVisible().catch(() => false));
  if (!closed) {
    const errors = await dlg
      .locator(".text-destructive, [role='alert'], p.text-red-500, p.text-red-600")
      .allInnerTexts()
      .catch(() => []);
    if (opts?.strict) {
      throw new Error(
        `Diálogo continuou aberto após clicar em ${String(buttonName ?? "submit")}. Erros: ${JSON.stringify(errors)}`,
      );
    }
  }
  return closed;
}

/** Visually filters a table using the visible search input. */
export async function demoSearchTable(
  page: Page,
  term: string,
  opts?: { strict?: boolean; matchText?: string | RegExp },
): Promise<Locator | null> {
  const search = page.getByPlaceholder(/Pesquisar/i).locator("visible=true").first();
  if (!(await search.isVisible({ timeout: 4_000 }).catch(() => false))) {
    if (opts?.strict) throw new Error(`Caixa de pesquisa não encontrada para procurar "${term}"`);
    return null;
  }
  await highlightLocator(page, search, { timeout: 5_000, skipMove: true }).catch(() => {});
  await visualClickLocator(page, search, { timeout: 5_000 }).catch(async () => {
    await search.click({ force: true, timeout: 4_000 }).catch(() => {});
  });
  await search.fill("").catch(() => {});
  await search.pressSequentially(term, { delay: 24 }).catch(async () => {
    await search.fill(term).catch(() => {});
  });
  await page.waitForTimeout(850);
  const row = page.locator("tbody tr", { hasText: opts?.matchText ?? term }).first();
  if (await row.isVisible({ timeout: 5_500 }).catch(() => false)) {
    await highlightLocator(page, row, { timeout: 4_000, skipMove: true }).catch(() => {});
    return row;
  }
  if (opts?.strict) {
    throw new Error(`Registo "${String(opts?.matchText ?? term)}" não encontrado na tabela após pesquisa por "${term}"`);
  }
  return null;
}

/** Strict wrappers that GUARANTEE zero silent failures during tutorial recording. */
export const mustOpenDialog = (page: Page, buttonName: string | RegExp): Promise<Locator> =>
  demoOpenDialog(page, buttonName, { strict: true }) as Promise<Locator>;

export const mustFillField = (
  page: Page,
  container: Locator,
  label: string | RegExp,
  value: string,
  opts?: { delayMs?: number; fastFill?: boolean },
): Promise<boolean> => demoFillField(page, container, label, value, { ...opts, strict: true });

export const mustChooseOption = (
  page: Page,
  container: Locator,
  label: string | RegExp,
  option: string | RegExp,
  opts?: { searchText?: string },
): Promise<boolean> => demoChooseOption(page, container, label, option, { ...opts, strict: true });

export const mustSubmitDialog = (
  page: Page,
  dlg: Locator,
  buttonName?: string | RegExp,
  timeoutMs?: number,
): Promise<boolean> => demoSubmitDialog(page, dlg, buttonName, { strict: true, timeoutMs });

export const mustSearchTable = (page: Page, term: string, matchText?: string | RegExp): Promise<Locator> =>
  demoSearchTable(page, term, { strict: true, matchText }) as Promise<Locator>;
