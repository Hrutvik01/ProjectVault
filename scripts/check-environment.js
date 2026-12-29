import { execFileSync, execSync } from 'node:child_process';
import process from 'node:process';

const major = Number.parseInt(process.versions.node.split('.')[0], 10);
const checks = [
  ['Node.js', major >= 26, `Detected ${process.version}; this project targets Node.js 26.x.`],
  ['npm', true, 'npm is available through the current Node.js installation.']
];

try {
  let npmVersion;

  // npm exposes its own CLI path when this script is run through `npm run`.
  // Calling that file with the current Node executable avoids Windows .cmd/.ps1
  // command-resolution differences.
  if (process.env.npm_execpath) {
    npmVersion = execFileSync(
      process.execPath,
      [process.env.npm_execpath, '--version'],
      { encoding: 'utf8', windowsHide: true }
    ).trim();
  } else {
    // Fallback for direct execution outside an npm script.
    const command = process.platform === 'win32' ? 'npm.cmd --version' : 'npm --version';
    npmVersion = execSync(command, { encoding: 'utf8', windowsHide: true }).trim();
  }

  checks[1][2] = `Detected npm ${npmVersion}.`;
} catch (error) {
  checks[1][1] = false;
  checks[1][2] = 'npm could not be launched by this Node.js process. Verify the npm installation and PATH.';
}

console.log('\nProject Vault — environment check\n');
for (const [name, passed, message] of checks) {
  console.log(`${passed ? 'PASS' : 'FAIL'}  ${name}: ${message}`);
}

if (checks.some(([, passed]) => !passed)) {
  process.exitCode = 1;
} else {
  console.log('\nEnvironment check passed.');
}
