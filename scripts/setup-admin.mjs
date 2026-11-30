// Run locally in a private terminal. This prints new credentials ONCE, never writes them to disk.
import {randomBytes} from 'node:crypto';
import {passwordHash,base32} from '../netlify/functions/lib/admin-crypto.mjs';
const password=randomBytes(24).toString('base64url');
const hash=await passwordHash(password);
const totp=base32(randomBytes(20));
console.log('PRIVATE OUTPUT: save in your password manager. Never paste this into chat, Git, screenshots or a shared log.');
console.log('Admin password (login only): '+password);
console.log('ADMIN_PASSWORD_HASH (Functions secret): '+hash);
console.log('ADMIN_TOTP_SECRET (Functions secret + authenticator manual setup key): '+totp);
console.log('Authenticator: time-based, SHA-1, 6 digits, 30 seconds. Label: Yashica Admin.');
