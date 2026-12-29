import { hashPin, validatePin } from '../src/security/pin.js';

function readHidden(promptText) {
  return new Promise((resolve, reject) => {
    const input = process.stdin;
    if (!input.isTTY || typeof input.setRawMode !== 'function') {
      reject(new Error('Run this command directly in an interactive PowerShell terminal.'));
      return;
    }

    let value = '';
    const cleanup = () => {
      input.setRawMode(false);
      input.pause();
      input.removeListener('data', onData);
      process.stdout.write('\n');
    };
    const onData = (chunk) => {
      for (const character of chunk.toString('utf8')) {
        if (character === '\u0003') {
          cleanup();
          reject(new Error('Cancelled.'));
          return;
        }
        if (character === '\r' || character === '\n') {
          cleanup();
          resolve(value);
          return;
        }
        if (character === '\u007f' || character === '\b') {
          value = value.slice(0, -1);
          process.stdout.write('\b \b');
          continue;
        }
        if (character >= '0' && character <= '9' && value.length < 12) {
          value += character;
          process.stdout.write('*');
        }
      }
    };

    process.stdout.write(promptText);
    input.setRawMode(true);
    input.resume();
    input.on('data', onData);
  });
}

try {
  const pin = await readHidden('Choose a new Project Vault PIN (6–12 digits): ');
  if (!validatePin(pin)) throw new Error('PIN must contain 6 to 12 digits.');

  const confirmation = await readHidden('Confirm your PIN: ');
  if (pin !== confirmation) throw new Error('PIN entries do not match.');

  const encodedHash = await hashPin(pin);
  process.stdout.write('\nPIN hash generated. The PIN itself was not displayed or saved.\n');
  process.stdout.write('Add the following value as the Vercel Sensitive environment variable INITIAL_PIN_HASH:\n\n');
  process.stdout.write(`${encodedHash}\n\n`);
  process.stdout.write('Keep this hash private. Do not commit it to GitHub.\n');
} catch (error) {
  process.stderr.write(`PIN hash generation failed: ${error.message}\n`);
  process.exitCode = 1;
}
