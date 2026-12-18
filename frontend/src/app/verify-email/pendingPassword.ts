// The password typed on /register or /login, kept in memory only (never stored) so that
// /verify-email can prove the code is confirming the password this visitor chose.
let pending: { email: string; password: string } | null = null;

export function setPendingPassword(email: string, password: string) {
  pending = { email: email.trim().toLowerCase(), password };
}

export function takePendingPassword(email: string): string | null {
  return pending && pending.email === email.trim().toLowerCase() ? pending.password : null;
}

export function clearPendingPassword() {
  pending = null;
}
