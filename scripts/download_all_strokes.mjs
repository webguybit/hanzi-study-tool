#!/usr/bin/env node
import fs from 'fs';
import https from 'https';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(__dirname, '..');
const STROKE_DIR = path.join(ROOT, 'public', 'hanzi-data');

fs.mkdirSync(STROKE_DIR, { recursive: true });

console.log('📥 Downloading stroke data for all simplified Chinese characters...\n');
console.log('⚠️  This will download ~9,000 character files (~200MB total)');
console.log('⏱️  Estimated time: 15-30 minutes depending on connection\n');

// Load HSK map to prioritize those characters
let hskMap = {};
const hskMapPath = path.join(ROOT, 'public', 'hsk-map.json');
if (fs.existsSync(hskMapPath)) {
  hskMap = JSON.parse(fs.readFileSync(hskMapPath, 'utf8'));
  console.log(`📚 Found ${Object.keys(hskMap).length} HSK characters to prioritize\n`);
}

let downloaded = 0;
let failed = 0;
let skipped = 0;

async function downloadChar(char) {
  return new Promise((resolve) => {
    const filepath = path.join(STROKE_DIR, `${char}.json`);
    
    // Skip if already exists
    if (fs.existsSync(filepath)) {
      skipped++;
      if (skipped % 100 === 0) {
        console.log(`  ℹ️  Skipped ${skipped} (already exist)`);
      }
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
          if (downloaded % 50 === 0) {
            console.log(`  ✓ Downloaded ${downloaded} characters...`);
          }
          resolve(true);
        });
      } else {
        failed++;
        if (failed % 100 === 0) {
          console.log(`  ✗ Failed: ${failed} characters`);
        }
        resolve(false);
      }
    }).on('error', () => {
      failed++;
      resolve(false);
    });
  });
}

async function downloadBatch(chars, batchSize = 10) {
  for (let i = 0; i < chars.length; i += batchSize) {
    const batch = chars.slice(i, i + batchSize);
    await Promise.all(batch.map(char => downloadChar(char)));
    
    // Small delay between batches to avoid overwhelming the server
    await new Promise(resolve => setTimeout(resolve, 100));
  }
}

// Method 1: Download HSK characters first (if available)
if (Object.keys(hskMap).length > 0) {
  console.log('📥 Phase 1: Downloading HSK characters...');
  const hskChars = Object.keys(hskMap);
  await downloadBatch(hskChars, 20);
  console.log(`\n✅ Phase 1 complete: ${downloaded} downloaded, ${skipped} skipped, ${failed} failed\n`);
}

// Method 2: Download from dictionary (CEDICT)
console.log('📥 Phase 2: Downloading characters from dictionary...');
const cedictPath = path.join(ROOT, 'data', 'cedict_ts.u8');
if (fs.existsSync(cedictPath)) {
  const cedictContent = fs.readFileSync(cedictPath, 'utf8');
  const charSet = new Set();
  
  // Extract all unique simplified Chinese characters
  const re = /^(\S+)\s+(\S+)\s+\[(.*?)\]\s*\/(.*)\/$/gm;
  let match;
  while ((match = re.exec(cedictContent)) !== null) {
    const simp = match[2];
    // Add each character
    for (const char of simp) {
      // Check if it's a CJK character
      const code = char.codePointAt(0);
      if (code >= 0x4E00 && code <= 0x9FFF) {
        charSet.add(char);
      }
    }
  }
  
  console.log(`   Found ${charSet.size} unique characters in dictionary`);
  const dictChars = Array.from(charSet);
  await downloadBatch(dictChars, 20);
  console.log(`\n✅ Phase 2 complete: ${downloaded} total, ${skipped} skipped, ${failed} failed\n`);
} else {
  console.log('   ⚠️  CEDICT file not found, skipping\n');
}

// Method 3: Download common simplified Chinese character range
console.log('📥 Phase 3: Downloading common CJK characters (4E00-9FFF)...');
console.log('   ⚠️  This will take a while! Press Ctrl+C to stop early.\n');

const startCode = 0x4E00; // Start of CJK Unified Ideographs
const endCode = 0x9FFF;   // End of CJK Unified Ideographs
const totalChars = endCode - startCode + 1;

console.log(`   Total range: ${totalChars} characters`);
console.log(`   Downloading in batches...\n`);

const allChars = [];
for (let code = startCode; code <= endCode; code++) {
  allChars.push(String.fromCodePoint(code));
}

await downloadBatch(allChars, 50);

console.log(`\n🎉 All downloads complete!`);
console.log(`\n📊 Final Statistics:`);
console.log(`   ✅ Successfully downloaded: ${downloaded}`);
console.log(`   ℹ️  Already existed (skipped): ${skipped}`);
console.log(`   ❌ Failed: ${failed}`);
console.log(`   📁 Total files in hanzi-data: ${fs.readdirSync(STROKE_DIR).length}`);
console.log(`\n✨ Your app now supports stroke animation for ${fs.readdirSync(STROKE_DIR).length} characters!\n`);

