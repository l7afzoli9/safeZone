import { describe, expect, it } from 'vitest';
import { buildWhatsAppUrl, validateAndFormatWhatsAppPhone } from '../emergency';

describe('validateAndFormatWhatsAppPhone', () => {
  it('normalizes Moroccan domestic mobile and landline numbers to +212', () => {
    expect(validateAndFormatWhatsAppPhone('0612345678')).toEqual({
      valid: true,
      digits: '212612345678',
      e164: '+212612345678',
    });
    expect(validateAndFormatWhatsAppPhone('07 12-34-56-78')).toEqual({
      valid: true,
      digits: '212712345678',
      e164: '+212712345678',
    });
    expect(validateAndFormatWhatsAppPhone('0522334455')).toEqual({
      valid: true,
      digits: '212522334455',
      e164: '+212522334455',
    });
  });

  it('accepts valid international numbers with + or 00 prefix', () => {
    expect(validateAndFormatWhatsAppPhone('+33 6 12 34 56 78')).toEqual({
      valid: true,
      digits: '33612345678',
      e164: '+33612345678',
    });
    expect(validateAndFormatWhatsAppPhone('00212612345678')).toEqual({
      valid: true,
      digits: '212612345678',
      e164: '+212612345678',
    });
  });

  it('rejects empty, alphabetic, and malformed inputs', () => {
    expect(validateAndFormatWhatsAppPhone('')).toEqual({ valid: false, digits: '', e164: '' });
    expect(validateAndFormatWhatsAppPhone('   ')).toEqual({ valid: false, digits: '', e164: '' });
    expect(validateAndFormatWhatsAppPhone('abc1234567')).toEqual({ valid: false, digits: '', e164: '' });
    expect(validateAndFormatWhatsAppPhone('+212-612-abc')).toEqual({ valid: false, digits: '', e164: '' });
    expect(validateAndFormatWhatsAppPhone('0123456789')).toEqual({ valid: false, digits: '', e164: '' });
  });

  it('rejects too-short (<8 digits) and too-long (>15 digits) numbers', () => {
    expect(validateAndFormatWhatsAppPhone('+212612').valid).toBe(false);
    expect(validateAndFormatWhatsAppPhone('1234567').valid).toBe(false);
    expect(validateAndFormatWhatsAppPhone('+1234567890123456').valid).toBe(false);
  });
});

describe('buildWhatsAppUrl', () => {
  it('builds encoded wa.me URL for valid phone numbers', () => {
    const url = buildWhatsAppUrl('0612345678', 'Urgence Amin: https://maps.google.com/?q=33.58,-7.63');
    expect(url).toBe(
      'https://wa.me/212612345678?text=Urgence%20Amin%3A%20https%3A%2F%2Fmaps.google.com%2F%3Fq%3D33.58%2C-7.63'
    );
  });

  it('returns null when phone number is invalid', () => {
    expect(buildWhatsAppUrl('invalid-phone', 'Help')).toBeNull();
  });
});
