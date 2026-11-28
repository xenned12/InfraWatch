const MAX_IMAGE_DATA_URL_LENGTH = 2_500_000;

export function isValidEmail(value: unknown): value is string {
  return (
    typeof value === 'string' &&
    value.trim().length <= 160 &&
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim())
  );
}

export function isValidPHPhone(value: unknown): value is string {
  if (typeof value !== 'string') return false;
  const digits = value.replace(/\s+/g, '');
  return /^(\+63|0)9\d{9}$/.test(digits);
}

export function normalizePHPhone(raw: string): string {
  const digits = raw.replace(/\s+/g, '');
  if (/^09\d{9}$/.test(digits)) {
    return `+63 ${digits.slice(1, 4)} ${digits.slice(4, 7)} ${digits.slice(7)}`;
  }
  if (/^\+639\d{9}$/.test(digits)) {
    return `+63 ${digits.slice(3, 6)} ${digits.slice(6, 9)} ${digits.slice(9)}`;
  }
  return raw.trim();
}

export function isValidSafeImageDataUrl(value: unknown): value is string {
  if (typeof value !== 'string') return false;
  if (value.length === 0 || value.length > MAX_IMAGE_DATA_URL_LENGTH) return false;
  return /^data:image\/(jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(value);
}

export function isValidNonEmptyString(
  value: unknown,
  minLen: number,
  maxLen: number
): value is string {
  return (
    typeof value === 'string' &&
    value.trim().length >= minLen &&
    value.trim().length <= maxLen
  );
}

export function isValidTicketStatus(
  value: unknown
): value is 'Submitted' | 'Verified' | 'Crew Dispatched' | 'Resolved' {
  return (
    value === 'Submitted' ||
    value === 'Verified' ||
    value === 'Crew Dispatched' ||
    value === 'Resolved'
  );
}

export function isValidSeverity(value: unknown): value is 'low' | 'medium' | 'high' {
  return value === 'low' || value === 'medium' || value === 'high';
}
