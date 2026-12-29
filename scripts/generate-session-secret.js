import { randomBytes } from 'node:crypto';

const secret = randomBytes(48).toString('base64url');
console.log('Add this value as the Vercel Sensitive environment variable SESSION_SECRET:');
console.log(secret);
console.log('\nKeep it private. Do not commit it to GitHub.');
