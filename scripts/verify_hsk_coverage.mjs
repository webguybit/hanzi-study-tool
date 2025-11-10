#!/usr/bin/env node
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(__dirname, '..');

console.log('🔍 Verifying HSK 1-9 Complete Coverage\n');

// Load HSK characters
const hskMapPath = path.join(ROOT, 'public', 'hsk-map.json');
const hskMap = JSON.parse(fs.readFileSync(hskMapPath, 'utf8'));

// Group by level
const hskByLevel = {};
for (const [char, level] of Object.entries(hskMap)) {
  if (!hskByLevel[level]) hskByLevel[level] = [];
  hskByLevel[level].push(char);
}

console.log('📚 HSK Character Counts:');
for (let level = 1; level <= 9; level++) {
  const count = hskByLevel[level]?.length || 0;
  console.log(`   HSK ${level}: ${count} characters`);
}
console.log(`   Total: ${Object.keys(hskMap).length} characters\n`);

// Check stroke data coverage
console.log('🖌️  Checking Stroke Data Coverage:');
const strokeDir = path.join(ROOT, 'public', 'hanzi-data');
const strokeFiles = new Set(
  fs.readdirSync(strokeDir)
    .filter(f => f.endsWith('.json'))
    .map(f => f.replace('.json', ''))
);

let strokesMissing = [];
for (const char of Object.keys(hskMap)) {
  if (!strokeFiles.has(char)) {
    strokesMissing.push(char);
  }
}

console.log(`   Total stroke files: ${strokeFiles.size}`);
console.log(`   HSK characters with strokes: ${Object.keys(hskMap).length - strokesMissing.length}`);
if (strokesMissing.length > 0) {
  console.log(`   ❌ Missing strokes: ${strokesMissing.length} characters`);
  console.log(`      Missing: ${strokesMissing.slice(0, 20).join(', ')}${strokesMissing.length > 20 ? '...' : ''}`);
} else {
  console.log(`   ✅ All HSK characters have stroke data!`);
}
console.log('');

// Check example sentences coverage
console.log('💬 Checking Example Sentences Coverage:');
const examplesPath = path.join(ROOT, 'public', 'examples.json');
const examplesIndexPath = path.join(ROOT, 'public', 'examples-index.json');

if (fs.existsSync(examplesIndexPath)) {
  const examplesIndex = JSON.parse(fs.readFileSync(examplesIndexPath, 'utf8'));
  const examples = JSON.parse(fs.readFileSync(examplesPath, 'utf8'));
  
  let hskWithExamples = 0;
  let hskWithoutExamples = [];
  
  for (const char of Object.keys(hskMap)) {
    if (examplesIndex[char] && examplesIndex[char].length > 0) {
      hskWithExamples++;
    } else {
      hskWithoutExamples.push(char);
    }
  }
  
  console.log(`   Total example sentences: ${examples.length}`);
  console.log(`   Characters with examples: ${Object.keys(examplesIndex).length}`);
  console.log(`   HSK characters with examples: ${hskWithExamples} / ${Object.keys(hskMap).length}`);
  console.log(`   Coverage: ${((hskWithExamples / Object.keys(hskMap).length) * 100).toFixed(1)}%`);
  
  if (hskWithoutExamples.length > 0) {
    console.log(`   ⚠️  Missing examples for ${hskWithoutExamples.length} HSK characters`);
    
    // Show by level
    const missingByLevel = {};
    for (const char of hskWithoutExamples) {
      const level = hskMap[char];
      if (!missingByLevel[level]) missingByLevel[level] = [];
      missingByLevel[level].push(char);
    }
    
    console.log('\n   Missing by HSK level:');
    for (let level = 1; level <= 9; level++) {
      if (missingByLevel[level]) {
        console.log(`      HSK ${level}: ${missingByLevel[level].length} chars - ${missingByLevel[level].slice(0, 10).join('')}${missingByLevel[level].length > 10 ? '...' : ''}`);
      }
    }
  } else {
    console.log(`   ✅ All HSK characters have examples!`);
  }
} else {
  console.log(`   ❌ Examples index not found`);
}

console.log('\n📊 Summary:');
console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');

const checks = [
  { name: 'HSK Character Mapping', status: Object.keys(hskMap).length >= 400 },
  { name: 'Stroke Data', status: strokesMissing.length === 0 },
  { name: 'Dictionary', status: fs.existsSync(path.join(ROOT, 'data', 'cedict_ts.u8')) },
  { name: 'Example Sentences', status: fs.existsSync(examplesIndexPath) }
];

for (const check of checks) {
  console.log(`   ${check.status ? '✅' : '❌'} ${check.name}`);
}

console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');

// Recommendations
if (strokesMissing.length > 0) {
  console.log('📝 To fix missing strokes:');
  console.log('   pnpm download:strokes\n');
}

