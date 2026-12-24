import { randomBytes } from "crypto";

/** Valores de exemplo que nunca podem ser usados em produção. */
const PLACEHOLDER_SECRETS = ["change-me", "mudar-para-algo-seguro-em-producao"];
const PLACEHOLDER_ADMIN_PASSWORDS = ["admin-password"];

/** Palavra-passe que era atribuída às contas criadas pelo administrador. */
export const LEGACY_AFFILIATE_PASSWORD = "Mindware123";

const DEV_SECRET = "dev-only-secret";
const DEV_ADMIN_PASSWORD = "admin-password";

export function isProduction() {
  return process.env.NODE_ENV === "production";
}

/** Em produção a API não arranca sem uma SECRET_KEY própria. */
export function resolveJwtSecret(value?: string): string {
  const secret = (value || "").trim();
  if (isProduction()) {
    if (!secret || PLACEHOLDER_SECRETS.includes(secret)) {
      throw new Error("SECRET_KEY em falta ou com um valor de exemplo. Defina um valor próprio antes de arrancar a API.");
    }
    return value as string;
  }
  return value || DEV_SECRET;
}

/** Devolve null em produção quando FIRST_ADMIN_PASSWORD não tem um valor próprio. */
export function resolveAdminPassword(value?: string): string | null {
  const password = value || "";
  if (isProduction()) {
    return !password || PLACEHOLDER_ADMIN_PASSWORDS.includes(password) ? null : password;
  }
  return password || DEV_ADMIN_PASSWORD;
}

export function placeholderAdminPasswords() {
  return [...PLACEHOLDER_ADMIN_PASSWORDS];
}

/** Valores públicos no repositório: ninguém os pode escolher como palavra-passe. */
export function isKnownPassword(password?: string) {
  return password === LEGACY_AFFILIATE_PASSWORD || PLACEHOLDER_ADMIN_PASSWORDS.includes(password || "");
}

/** Palavra-passe aleatória para contas cujo dono ainda vai definir a sua. */
export function randomPassword() {
  return randomBytes(32).toString("base64url");
}
