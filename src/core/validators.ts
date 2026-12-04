/** Reusable form validators. Each returns an error message, or '' when valid. */

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_RE = /^[6-9]\d{9}$/;
const REG_NO_RE = /^[A-Za-z0-9]{6,15}$/;

export const validators = {
  required(value: unknown, label: string): string {
    const empty =
      value === undefined ||
      value === null ||
      (typeof value === 'string' && value.trim() === '') ||
      (Array.isArray(value) && value.length === 0) ||
      (typeof value === 'number' && Number.isNaN(value));
    return empty ? `${label} is required` : '';
  },

  email(value: string): string {
    if (!value.trim()) return 'Email is required';
    return EMAIL_RE.test(value.trim()) ? '' : 'Enter a valid email address (e.g. name@college.edu)';
  },

  password(value: string): string {
    if (!value) return 'Password is required';
    if (value.length < 8) return 'Password must be at least 8 characters';
    if (!/[A-Za-z]/.test(value) || !/\d/.test(value)) return 'Use at least one letter and one number';
    return '';
  },

  phone(value: string): string {
    if (!value.trim()) return 'Phone number is required';
    return PHONE_RE.test(value.trim()) ? '' : 'Enter a valid 10-digit mobile number';
  },

  registrationNumber(value: string): string {
    if (!value.trim()) return 'Registration number is required';
    return REG_NO_RE.test(value.trim()) ? '' : 'Use 6–15 letters or digits';
  },

  range(value: number | null, min: number, max: number, label: string): string {
    if (value === null || Number.isNaN(value)) return `${label} is required`;
    if (value < min || value > max) return `${label} must be between ${min} and ${max}`;
    return '';
  },

  optionalRange(value: number | null, min: number, max: number, label: string): string {
    if (value === null || Number.isNaN(value)) return '';
    return validators.range(value, min, max, label);
  },

  dateNotPast(value: string, label: string): string {
    if (!value) return `${label} is required`;
    return new Date(value).getTime() < Date.now() - 86_400_000 ? `${label} cannot be in the past` : '';
  },
};

export type FormErrors = Record<string, string>;

/** True when any error message in the map is non-empty. */
export function hasErrors(errors: Record<string, string | undefined>): boolean {
  return Object.values(errors).some(Boolean);
}

/** Converts a comma/newline separated text area into a clean string array. */
export function splitList(text: string, separator: RegExp = /[,\n]/): string[] {
  return text
    .split(separator)
    .map((s) => s.trim())
    .filter(Boolean);
}
