import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
const alphabet="ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
function base32(bytes:Buffer){let bits=0,value=0,out="";for(const b of bytes){value=(value<<8)|b;bits+=8;while(bits>=5){out+=alphabet[(value>>>(bits-5))&31];bits-=5;}}if(bits)out+=alphabet[(value<<(5-bits))&31];return out;}
function decode(s:string){let bits=0,value=0;const out:number[]=[];for(const c of s.replace(/=|\s/g,"").toUpperCase()){const n=alphabet.indexOf(c);if(n<0)throw new Error("Invalid base32 secret");value=(value<<5)|n;bits+=5;if(bits>=8){out.push((value>>>(bits-8))&255);bits-=8;}}return Buffer.from(out);}
export function generateTotpSecret(){return base32(randomBytes(20));}
export function totpCode(secret:string, counter=Math.floor(Date.now()/30000)){const b=Buffer.alloc(8);b.writeBigUInt64BE(BigInt(counter));const h=createHmac("sha1",decode(secret)).update(b).digest();const o=h[h.length-1]&15;const n=(h.readUInt32BE(o)&0x7fffffff)%1_000_000;return String(n).padStart(6,"0");}
export function verifyTotp(secret:string,code:string){if(!/^\d{6}$/.test(code))return false;const now=Math.floor(Date.now()/30000);for(let w=-1;w<=1;w++){const expected=Buffer.from(totpCode(secret,now+w));const actual=Buffer.from(code);if(expected.length===actual.length&&timingSafeEqual(expected,actual))return true;}return false;}
