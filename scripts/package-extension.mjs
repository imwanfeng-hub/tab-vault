import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const distDir = path.join(rootDir, 'dist');
const releaseDir = path.join(rootDir, 'release');

const pkg = JSON.parse(fs.readFileSync(path.join(rootDir, 'package.json'), 'utf8'));
const version = pkg.version || '1.0.0';

const requiredFiles = [
  'manifest.json',
  'index.html',
  'background.js',
  'icons/icon16.png',
  'icons/icon32.png',
  'icons/icon48.png',
  'icons/icon128.png',
];

for (const rel of requiredFiles) {
  const full = path.join(distDir, rel);
  if (!fs.existsSync(full)) {
    console.error(`[package] Missing required build file: dist/${rel}. Run "npm run build" first.`);
    process.exit(1);
  }
}

const manifest = JSON.parse(fs.readFileSync(path.join(distDir, 'manifest.json'), 'utf8'));
if (manifest.manifest_version !== 3) {
  console.error('[package] manifest.json must be Manifest V3.');
  process.exit(1);
}

fs.mkdirSync(releaseDir, { recursive: true });

const chromeZip = path.join(releaseDir, `tab-vault-chrome-v${version}.zip`);
const edgeZip = path.join(releaseDir, `tab-vault-edge-v${version}.zip`);

for (const z of [chromeZip, edgeZip]) {
  if (fs.existsSync(z)) fs.unlinkSync(z);
}

function createZipFromDist(targetZip) {
  if (process.platform === 'win32') {
    execFileSync(
      'powershell',
      [
        '-NoProfile',
        '-Command',
        `Compress-Archive -Path '${path.join(distDir, '*')}' -DestinationPath '${targetZip}' -Force`,
      ],
      { stdio: 'inherit' }
    );
  } else {
    execFileSync('zip', ['-r', '-q', targetZip, '.'], {
      cwd: distDir,
      stdio: 'inherit',
    });
  }
}

createZipFromDist(chromeZip);
fs.copyFileSync(chromeZip, edgeZip);

const chromeSizeKb = (fs.statSync(chromeZip).size / 1024).toFixed(1);
const edgeSizeKb = (fs.statSync(edgeZip).size / 1024).toFixed(1);

console.log(`[package] Chrome Web Store bundle ready: release/${path.basename(chromeZip)} (${chromeSizeKb} KB)`);
console.log(`[package] Microsoft Edge Add-ons bundle ready: release/${path.basename(edgeZip)} (${edgeSizeKb} KB)`);
