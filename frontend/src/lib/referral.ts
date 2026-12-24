/** URL público do Mindgest. Só deve ser lido no servidor. */
export function getMindgestAppUrl() {
  return (
    process.env.MINDGEST_APP_URL ||
    process.env.NEXT_PUBLIC_MINDGEST_APP_URL ||
    "https://mindgest.mindware.ao"
  )
    .trim()
    .replace(/^['"]|['"]$/g, "");
}

export function buildReferralLink(mindgestAppUrl: string, affiliateCode?: string | null) {
  if (!affiliateCode) return "";
  return `${mindgestAppUrl.replace(/\/+$/, "")}/auth/register?ref=${affiliateCode}`;
}
