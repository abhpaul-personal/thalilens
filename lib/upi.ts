export const FOUNDING_DEPOSIT_RUPEES = 99;

// SPEC.md T8 founding offer. Falls back to empty strings if the env vars
// aren't set yet, rather than throwing — the card itself checks for that
// and tells the admin instead of showing a broken link.
export function upiPaymentLink(): string | null {
  const pa = process.env.UPI_ID;
  const pn = process.env.UPI_NAME;
  if (!pa || !pn) return null;
  const params = new URLSearchParams({
    pa,
    pn,
    am: String(FOUNDING_DEPOSIT_RUPEES),
    cu: "INR",
    tn: "ThaliLens founding deposit",
  });
  return `upi://pay?${params.toString()}`;
}

export function upiId(): string | null {
  return process.env.UPI_ID || null;
}

// Falls back to null if the env var isn't set yet, same as upiPaymentLink —
// the /about page then shows plain text instead of a broken link.
export function adminWhatsAppLink(): string | null {
  const number = process.env.ADMIN_WHATSAPP_NUMBER;
  if (!number) return null;
  return `https://wa.me/91${number}`;
}
