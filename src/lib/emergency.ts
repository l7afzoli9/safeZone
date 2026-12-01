/**
 * Pure helpers for emergency contact phone validation and WhatsApp deep-link generation.
 */

export interface PhoneValidationResult {
  valid: boolean;
  /** Digits-only international format expected by wa.me (without leading '+') */
  digits: string;
  /** Display E.164 format with leading '+' */
  e164: string;
}

/**
 * Normalizes and validates phone numbers for WhatsApp deep links (`https://wa.me/<digits>`).
 * Converts Moroccan domestic numbers (05/06/07xxxxxxxx) to +212..., and accepts
 * international numbers with 8 to 15 digits.
 */
export function validateAndFormatWhatsAppPhone(rawPhone: string): PhoneValidationResult {
  const trimmed = rawPhone.trim();
  if (!trimmed) {
    return { valid: false, digits: '', e164: '' };
  }

  // Reject inputs containing letters or unexpected symbols
  if (/[a-zA-Z]/.test(trimmed)) {
    return { valid: false, digits: '', e164: '' };
  }

  let cleaned = trimmed.replace(/[\s().-]+/g, '');
  if (cleaned.startsWith('00')) {
    cleaned = `+${cleaned.slice(2)}`;
  }

  // Convert Moroccan domestic 10-digit numbers (05/06/07...) to +212...
  if (/^0[567]\d{8}$/.test(cleaned)) {
    cleaned = `+212${cleaned.slice(1)}`;
  }

  const digits = cleaned.startsWith('+') ? cleaned.slice(1) : cleaned;
  if (!/^\d{8,15}$/.test(digits) || digits.startsWith('0')) {
    return { valid: false, digits: '', e164: '' };
  }

  return {
    valid: true,
    digits,
    e164: `+${digits}`,
  };
}

export function buildWhatsAppUrl(phone: string, message: string): string | null {
  const parsed = validateAndFormatWhatsAppPhone(phone);
  if (!parsed.valid) return null;
  return `https://wa.me/${parsed.digits}?text=${encodeURIComponent(message)}`;
}
