// PromptPay QR payload (EMVCo merchant-presented mode, Thai PromptPay profile).
// Scanning it in any Thai bank app opens a transfer to `id` with the amount filled in.

const tlv = (tag: string, value: string) => tag + String(value.length).padStart(2, "0") + value;

/** CRC-16/CCITT-FALSE (poly 0x1021, init 0xFFFF), as the EMVCo spec requires. */
function crc16(s: string): string {
  let crc = 0xffff;
  for (let i = 0; i < s.length; i++) {
    crc ^= s.charCodeAt(i) << 8;
    for (let b = 0; b < 8; b++) crc = crc & 0x8000 ? ((crc << 1) ^ 0x1021) & 0xffff : (crc << 1) & 0xffff;
  }
  return crc.toString(16).toUpperCase().padStart(4, "0");
}

/** Kind of PromptPay ID the digits form, or null if it is not one. */
export function promptPayKind(id: string): "phone" | "taxId" | "eWallet" | null {
  const d = id.replace(/\D/g, "");
  if (d.length === 10 && d.startsWith("0")) return "phone";
  if (d.length === 13) return "taxId"; // national ID or tax ID
  if (d.length === 15) return "eWallet";
  return null;
}

/** Payload for a PromptPay QR. `satang` (> 0) fixes the amount; omit it for a reusable QR. */
export function promptPayPayload(id: string, satang?: number): string {
  const d = id.replace(/\D/g, "");
  const kind = promptPayKind(d);
  if (!kind) throw new Error("PromptPay ID must be a 10-digit phone, 13-digit ID or 15-digit e-wallet number");
  if (satang !== undefined && (!Number.isInteger(satang) || satang <= 0)) throw new Error("Amount must be a positive whole number of satang");

  const target =
    kind === "phone" ? tlv("01", "0066" + d.slice(1)) : kind === "taxId" ? tlv("02", d) : tlv("03", d);
  const amount = satang === undefined ? "" : tlv("54", `${Math.floor(satang / 100)}.${String(satang % 100).padStart(2, "0")}`);
  const body =
    tlv("00", "01") +
    tlv("01", satang === undefined ? "11" : "12") + // 11 = reusable, 12 = one-off with amount
    tlv("29", tlv("00", "A000000677010111") + target) +
    tlv("58", "TH") +
    tlv("53", "764") + // THB
    amount +
    "6304";
  return body + crc16(body);
}
