#!/usr/bin/env node
import fs from 'fs';
import https from 'https';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(__dirname, '..');
const STROKE_DIR = path.join(ROOT, 'public', 'hanzi-data');

fs.mkdirSync(STROKE_DIR, { recursive: true });

// Get characters from command line arguments
const chars = process.argv.slice(2).join('').split('');

if (chars.length === 0) {
  console.log('📥 Usage: node scripts/download_chars.mjs <characters>');
  console.log('\nExamples:');
  console.log('  node scripts/download_chars.mjs 鸡蛋');
  console.log('  node scripts/download_chars.mjs 你好世界');
  console.log('  node scripts/download_chars.mjs "早餐 午餐 晚餐"');
  process.exit(0);
}

// Remove duplicates and filter to only Chinese characters
const uniqueChars = [...new Set(chars)].filter(char => {
  const code = char.codePointAt(0);
  return code && code >= 0x4E00 && code <= 0x9FFF;
});

if (uniqueChars.length === 0) {
  console.log('❌ No valid Chinese characters found!');
  process.exit(1);
}

console.log(`📥 Downloading stroke data for ${uniqueChars.length} characters...\n`);

let downloaded = 0;
let skipped = 0;
let failed = 0;

async function downloadChar(char) {
  return new Promise((resolve) => {
    const filepath = path.join(STROKE_DIR, `${char}.json`);
    
    // Skip if already exists
    if (fs.existsSync(filepath)) {
      console.log(`  ✓ ${char} (already exists)`);
      skipped++;
      resolve(true);
      return;
    }
    
    const url = `https://cdn.jsdelivr.net/npm/hanzi-writer-data@latest/${encodeURIComponent(char)}.json`;
    
    https.get(url, (res) => {
      if (res.statusCode === 200) {
        const file = fs.createWriteStream(filepath);
        res.pipe(file);
        file.on('finish', () => {
          file.close();
          downloaded++;
          console.log(`  ✓ ${char} (downloaded)`);
          resolve(true);
        });
      } else {
        failed++;
        console.log(`  ✗ ${char} (not found on CDN)`);
        resolve(false);
      }
    }).on('error', (err) => {
      failed++;
      console.log(`  ✗ ${char} (error: ${err.message})`);
      resolve(false);
    });
  });
}

// Download all characters
for (const char of uniqueChars) {
  await downloadChar(char);
}

console.log(`\n✅ Complete!`);
console.log(`   Downloaded: ${downloaded}`);
console.log(`   Already existed: ${skipped}`);
if (failed > 0) {
  console.log(`   Failed: ${failed}`);
}

console.log(`\n📝 Next steps:`);
console.log(`   1. Restart your dev server: pnpm dev`);
console.log(`   2. Try typing the characters you just downloaded!`);
console.log(`   3. They should now have stroke animations\n`);

