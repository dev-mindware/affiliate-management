const SUPPORT_WHATSAPP_NUMBER = "244943100922";

export const SUPPORT_WHATSAPP_LABEL = "943 100 922";
export const SUPPORT_EMAIL = "geral@mindware.ao";
export const PARTNER_PROGRAM_VIDEO_URL = "https://youtu.be/7vC-tyr3uS0";

export function supportWhatsappUrl(message: string) {
  return `https://wa.me/${SUPPORT_WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;
}
