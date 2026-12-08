// Validaciones del formulario (espejo de las reglas del servidor, que siempre vuelve a validar).
export const PRAYER_MIN_LENGTH = 10;
export const PRAYER_MAX_LENGTH = 1000;

export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim());
}

export function validatePassword(password: string): string | null {
  return password.length < 8 ? 'La contraseña debe tener al menos 8 caracteres.' : null;
}

export function validatePrayerText(text: string): string | null {
  const trimmed = text.trim();
  if (trimmed.length < PRAYER_MIN_LENGTH) {
    return `Escribí al menos ${PRAYER_MIN_LENGTH} caracteres para que podamos orar por tu pedido.`;
  }
  if (trimmed.length > PRAYER_MAX_LENGTH) return `El texto no puede superar los ${PRAYER_MAX_LENGTH} caracteres.`;
  return null;
}

export function isValidPhone(phone: string): boolean {
  return /^\+?[0-9 ()-]{6,20}$/.test(phone.trim());
}
