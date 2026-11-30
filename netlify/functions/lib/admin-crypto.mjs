import {createHash, createHmac, randomBytes, scrypt, timingSafeEqual} from 'node:crypto';
import {promisify} from 'node:util';
const derive = promisify(scrypt);
const opts = {N: 131072, r: 8, p: 1, maxmem: 192 * 1024 * 1024};
export const digest = value => createHash('sha256').update(value).digest('hex');
export const keyed = (key,value) => createHmac('sha256',key).update(value).digest('hex');
export const token = () => randomBytes(32).toString('base64url');
export const hashPattern = /^scrypt\$[a-f0-9]{32}\$[a-f0-9]{64}$/;
export async function passwordHash(password, salt=randomBytes(16).toString('hex')) {
  return `scrypt$${salt}$${(await derive(password,Buffer.from(salt,'hex'),32,opts)).toString('hex')}`;
}
export async function verifyPassword(password, stored) {
  if (typeof password !== 'string' || password.length < 1 || Buffer.byteLength(password) > 256 || !hashPattern.test(stored)) return false;
  const actual=await passwordHash(password,stored.split('$')[1]);
  return timingSafeEqual(Buffer.from(actual),Buffer.from(stored));
}
const alphabet='ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
export function base32(bytes) {
  let bits=0,value=0,result='';
  for (const byte of bytes) {value=(value<<8)|byte;bits+=8;while(bits>=5){result+=alphabet[(value>>>(bits-=5))&31];}}
  if(bits) result+=alphabet[(value<<(5-bits))&31];
  return result;
}
function unbase32(secret) {
  let bits=0,value=0; const bytes=[];
  for(const ch of secret){value=(value<<5)|alphabet.indexOf(ch);bits+=5;if(bits>=8){bytes.push((value>>>(bits-=8))&255);}}
  return Buffer.from(bytes);
}
export const totpPattern = /^[A-Z2-7]{32}$/;
export function otpAt(secret,step,digits=6) {
  const counter=Buffer.alloc(8);counter.writeBigUInt64BE(BigInt(step));
  const h=createHmac('sha1',unbase32(secret)).update(counter).digest();
  const offset=h[h.length-1]&15;
  return String((h.readUInt32BE(offset)&0x7fffffff)%10**digits).padStart(digits,'0');
}
export function validStep(secret,code,now=Date.now()) {
  if(typeof code!=='string'||!/^\d{6}$/.test(code)||!totpPattern.test(secret)) return null;
  const step=Math.floor(now/30000);
  // Accept only a narrow clock-skew window; the database prevents reusing any accepted step.
  for(const offset of [0,-1,1]) if(timingSafeEqual(Buffer.from(otpAt(secret,step+offset)),Buffer.from(code))) return step+offset;
  return null;
}
