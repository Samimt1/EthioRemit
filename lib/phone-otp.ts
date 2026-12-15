import { createHmac, randomInt, timingSafeEqual } from "node:crypto";
export const OTP_TTL_MS = 5 * 60 * 1000;
export const OTP_RESEND_COOLDOWN_MS = 60 * 1000;
export const OTP_SEND_WINDOW_MS = 60 * 60 * 1000;
export const OTP_MAX_SENDS_PER_WINDOW = 3;
export const OTP_MAX_ATTEMPTS = 5;
function otpSecret() {
  const value = process.env.AUTH_SECRET;
  if (!value || value.length < 32) throw new Error("AUTH_SECRET must be at least 32 characters.");
  return value;
}
export function normalizePhone(input: string): string | null {
  const raw = input.trim().replace(/[\s().-]/g, "");
  let digits = raw.startsWith("+") ? raw.slice(1) : raw;
  if (/^0[79]\d{8}$/.test(digits)) digits = "251" + digits.slice(1);
  else if (/^[79]\d{8}$/.test(digits)) digits = "251" + digits;
  if (!/^\d{8,15}$/.test(digits) || digits.startsWith("0")) return null;
  return "+" + digits;
}
export function generateOtp() { return randomInt(0, 1_000_000).toString().padStart(6, "0"); }
export function hashOtp(userId: string, phone: string, code: string) {
  return createHmac("sha256", otpSecret()).update(userId + ":" + phone + ":" + code).digest("hex");
}
export function safeHashCompare(a: string, b: string) {
  const left = Buffer.from(a, "hex"), right = Buffer.from(b, "hex");
  return left.length === right.length && timingSafeEqual(left, right);
}
export function maskPhone(phone: string) { return phone.length > 6 ? phone.slice(0, 4) + "••••" + phone.slice(-3) : "••••"; }
