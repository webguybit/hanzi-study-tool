#!/usr/bin/env node
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { exec } from 'child_process';
import { promisify } from 'util';
import readline from 'readline';

const execAsync = promisify(exec);
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(__dirname, '..');

console.log('📥 Downloading Example Sentences for ALL HSK 1-9 Characters\n');

// Load HSK characters
const hskMapPath = path.join(ROOT, 'public', 'hsk-map.json');
const hskMap = JSON.parse(fs.readFileSync(hskMapPath, 'utf8'));
const hskChars = new Set(Object.keys(hskMap));

console.log(`🎯 Target: ${hskChars.size} HSK characters\n`);

// Prepare output paths
const examplesPath = path.join(ROOT, 'public', 'examples.json');
const examplesIndexPath = path.join(ROOT, 'public', 'examples-index.json');
const tempDir = path.join(ROOT, 'temp');

if (!fs.existsSync(tempDir)) {
  fs.mkdirSync(tempDir, { recursive: true });
}

const sentenceFile = path.join(tempDir, 'sentences_cmn.tsv');
const sentenceAllFile = path.join(tempDir, 'sentences_all.tsv');
const linksFile = path.join(tempDir, 'links.tsv');

// Check if files already exist
const needsDownload = !fs.existsSync(sentenceFile) || !fs.existsSync(linksFile) || !fs.existsSync(sentenceAllFile);

if (needsDownload) {
  console.log('📦 Step 1: Downloading Tatoeba data...');
  console.log('   This may take several minutes (~500MB)\n');
  
  try {
    if (!fs.existsSync(sentenceAllFile)) {
      console.log('   Downloading all sentences (~300MB)...');
      await execAsync(`curl -L "https://downloads.tatoeba.org/exports/sentences_detailed.tsv" > ${sentenceAllFile}`);
    }
    
    if (!fs.existsSync(sentenceFile)) {
      console.log('   Filtering Chinese sentences...');
      await execAsync(`grep "\\tcmn\\t" ${sentenceAllFile} > ${sentenceFile}`);
    }
    
    if (!fs.existsSync(linksFile)) {
      console.log('   Downloading translation links (~200MB)...');
      await execAsync(`curl -L "https://downloads.tatoeba.org/exports/links.tsv" > ${linksFile}`);
    }
    
    console.log('   ✅ Downloads complete!\n');
  } catch (error) {
    console.error('   ❌ Download failed:', error.message);
    console.log('\n📝 Manual Download Instructions:');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');
    console.log('1. Download all sentences:');
    console.log('   curl -L "https://downloads.tatoeba.org/exports/sentences_detailed.tsv" > temp/sentences_all.tsv\n');
    console.log('2. Filter Chinese sentences:');
    console.log('   grep "\\tcmn\\t" temp/sentences_all.tsv > temp/sentences_cmn.tsv\n');
    console.log('3. Download translation links:');
    console.log('   curl -L "https://downloads.tatoeba.org/exports/links.tsv" > temp/links.tsv\n');
    console.log('4. Then run this script again\n');
    process.exit(1);
  }
} else {
  console.log('📦 Step 1: Using cached Tatoeba data\n');
}

console.log('📊 Step 2: Processing sentences (memory-efficient stream)...\n');

// Build translation links map (sentence_id -> [translation_ids])
console.log('   Building translation links...');
const links = new Map();

const linksStream = fs.createReadStream(linksFile, { encoding: 'utf8' });
const linksRL = readline.createInterface({ input: linksStream });

let linksCount = 0;
for await (const line of linksRL) {
  const [id, translationId] = line.split('\t');
  if (!links.has(id)) links.set(id, []);
  links.get(id).push(translationId);
  linksCount++;
  if (linksCount % 100000 === 0) {
    process.stdout.write(`\r   Links processed: ${linksCount.toLocaleString()}`);
  }
}
console.log(`\r   Links processed: ${linksCount.toLocaleString()} ✅\n`);

// Build sentence ID map (from all sentences)
console.log('   Building sentence ID map...');
const sentenceMap = new Map(); // id -> { text, lang }

const allSentencesStream = fs.createReadStream(sentenceAllFile, { encoding: 'utf8' });
const allSentencesRL = readline.createInterface({ input: allSentencesStream });

let sentencesCount = 0;
for await (const line of allSentencesRL) {
  const parts = line.split('\t');
  if (parts.length >= 3) {
    const id = parts[0];
    const lang = parts[1];
    const text = parts[2];
    sentenceMap.set(id, { text, lang });
    sentencesCount++;
    if (sentencesCount % 100000 === 0) {
      process.stdout.write(`\r   Sentences indexed: ${sentencesCount.toLocaleString()}`);
    }
  }
}
console.log(`\r   Sentences indexed: ${sentencesCount.toLocaleString()} ✅\n`);

// Process Chinese sentences and find HSK character matches
console.log('   Finding HSK character examples...');
const examples = [];
const charToExamples = new Map(); // char -> [example indices]

const cmnStream = fs.createReadStream(sentenceFile, { encoding: 'utf8' });
const cmnRL = readline.createInterface({ input: cmnStream });

let processed = 0;
let matched = 0;

for await (const line of cmnRL) {
  const parts = line.split('\t');
  if (parts.length >= 3) {
    const id = parts[0];
    const zh = parts[2].trim();
    
    // Check if sentence contains any HSK characters
    const charsInSentence = new Set([...zh].filter(c => hskChars.has(c)));
    
    if (charsInSentence.size > 0) {
      // Find English translation
      const translationIds = links.get(id) || [];
      let en = null;
      
      for (const tid of translationIds) {
        const translation = sentenceMap.get(tid);
        if (translation && translation.lang === 'eng') {
          en = translation.text;
          break;
        }
      }
      
      if (en) {
        const exampleIndex = examples.length;
        examples.push({ zh, en });
        
        // Add to index for each HSK character in sentence
        for (const char of charsInSentence) {
          if (!charToExamples.has(char)) {
            charToExamples.set(char, []);
          }
          // Limit to 10 examples per character to save memory
          if (charToExamples.get(char).length < 10) {
            charToExamples.get(char).push(exampleIndex);
          }
        }
        
        matched++;
        
        // Stop if we have examples for all HSK chars with good coverage
        if (charToExamples.size === hskChars.size && matched >= hskChars.size * 5) {
          console.log(`   Early stop: Full coverage achieved!`);
          break;
        }
      }
    }
    
    processed++;
    if (processed % 10000 === 0) {
      const coverage = ((charToExamples.size / hskChars.size) * 100).toFixed(1);
      process.stdout.write(`\r   Processed: ${processed.toLocaleString()} | Matched: ${matched.toLocaleString()} | Coverage: ${coverage}%`);
    }
  }
}

console.log(`\r   Processed: ${processed.toLocaleString()} | Matched: ${matched.toLocaleString()} | Coverage: ${((charToExamples.size / hskChars.size) * 100).toFixed(1)}% ✅\n`);

// Save examples
console.log('💾 Step 3: Saving examples...\n');

const examplesIndex = {};
for (const [char, indices] of charToExamples.entries()) {
  examplesIndex[char] = indices;
}

fs.writeFileSync(examplesPath, JSON.stringify(examples, null, 2));
fs.writeFileSync(examplesIndexPath, JSON.stringify(examplesIndex, null, 2));

console.log(`   ✅ Saved ${examples.length.toLocaleString()} example sentences`);
console.log(`   ✅ Indexed ${charToExamples.size} / ${hskChars.size} HSK characters`);
console.log(`   ✅ Coverage: ${((charToExamples.size / hskChars.size) * 100).toFixed(1)}%\n`);

// Show missing characters
const missing = [...hskChars].filter(c => !charToExamples.has(c));
if (missing.length > 0) {
  console.log(`⚠️  ${missing.length} HSK characters still without examples:`);
  const missingByLevel = {};
  for (const char of missing) {
    const level = hskMap[char];
    if (!missingByLevel[level]) missingByLevel[level] = [];
    missingByLevel[level].push(char);
  }
  for (let level = 1; level <= 9; level++) {
    if (missingByLevel[level]) {
      console.log(`   HSK ${level}: ${missingByLevel[level].join('')}`);
    }
  }
  console.log('\n   Note: These characters may be rare in natural sentences.');
}

// Keep temp files for future runs
console.log('\n💾 Keeping temp files for faster re-runs (delete temp/ to re-download)\n');

console.log('✨ Done! Your app now has example sentences for HSK characters.\n');
console.log('Next steps:');
console.log('   pnpm build       # Rebuild the app');
console.log('   pnpm dev         # Start development server\n');

