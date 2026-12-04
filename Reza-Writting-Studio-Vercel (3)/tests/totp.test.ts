import {describe,expect,it} from 'vitest';
import {totpCode,generateTotpSecret} from '../lib/totp';
describe('TOTP RFC 6238 SHA-1 vector',()=>{
 it('generates the known 59-second six-digit code',()=>expect(totpCode('GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ',1)).toBe('287082'));
 it('generates base32 secrets of useful length',()=>expect(generateTotpSecret()).toMatch(/^[A-Z2-7]{32}$/));
});
