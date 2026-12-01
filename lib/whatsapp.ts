const DEFAULT_MESSAGE = "Halo Admin nalbook, saya butuh bantuan.";

export function getWhatsAppUrl(message = DEFAULT_MESSAGE): string | null {
  const number = process.env.NEXT_PUBLIC_WHATSAPP_NUMBER?.replace(/\D/g, "");

  if (!number) return null;

  return `https://wa.me/${number}?text=${encodeURIComponent(message)}`;
}
