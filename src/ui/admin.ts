// Admin password of the admin page and the ideas page. Only a light lock that is checked in the browser:
// window.ADMIN_HASH (src/config.ts) is the SHA-256 of the password.
const KEY = 'santa-admin';

export const isAdmin = () => !!window.ADMIN_HASH && sessionStorage.getItem(KEY) === window.ADMIN_HASH;

export async function logIn(password: string) {
  const bytes = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(password)));
  const hash = [...bytes].map((byte) => byte.toString(16).padStart(2, '0')).join('');
  if (!window.ADMIN_HASH || hash !== window.ADMIN_HASH) return false;
  sessionStorage.setItem(KEY, hash);
  return true;
}

export const logOut = () => sessionStorage.removeItem(KEY);
