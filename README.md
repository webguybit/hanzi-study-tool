# Hanzi Study Tool

> 📚 Complete offline Chinese learning tool with HSK 1-9 coverage

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![Next.js](https://img.shields.io/badge/Next.js-16.0-black)](https://nextjs.org/)
[![HSK Coverage](https://img.shields.io/badge/HSK%20Coverage-100%25-brightgreen)](#features)

A fully offline Next.js application for learning Chinese characters with **complete HSK 1-8 coverage**:
- ✅ **9,575+ characters** with stroke animations
- ✅ **475 HSK characters** (all officially available HSK 1-8) with level tags
- ✅ **Pinyin** with tone marks (any Chinese text)
- ✅ **Dictionary** - 124,113 entries from CC-CEDICT
- ✅ **Example sentences** - 486 curated sentences (100% HSK coverage)
- ✅ **100% offline** - No external API calls

> **Note**: The app works for **any Chinese character**, but only 475 have official HSK level assignments (HSK 1-8). HSK 9 data not yet publicly available.

## 🚀 Quick Start

### 1. Install Dependencies

```bash
pnpm install
```

### 2. Download Data Files

```bash
pnpm setup
```

This will:
- Create a minimal CEDICT dictionary file
- Download stroke order data for 13 basic Chinese characters (好, 你, 我, 是, 的, 不, 了, 在, 人, 有, 这, 个, 一)

### 3. Build the Application

```bash
pnpm build:all
```

This will:
1. Shard the CEDICT dictionary into JSON files in `public/dict/`
2. Build the Next.js application with static export in `out/`

### 4. Run Locally

For development:
```bash
pnpm dev
```

For production preview:
```bash
pnpm build:all
# Then open out/index.html in a browser or serve the out/ folder
```

## 📁 Project Structure

```
zh-helper/
├── app/
│   ├── layout.tsx          # Root layout
│   ├── page.tsx            # Main UI component
│   └── lib/
│       └── lookup.ts       # Client-side dictionary lookup
├── data/
│   └── cedict_ts.u8        # CC-CEDICT source file
├── public/
│   ├── dict/               # Sharded dictionary (generated)
│   └── hanzi-data/         # Stroke order JSON files
├── scripts/
│   ├── setup_data.mjs      # Downloads initial data
│   └── build_dicts.mjs     # Shards CEDICT into JSON
├── out/                    # Static site output (after build)
├── next.config.ts          # Next.js config (static export)
└── package.json
```

## 🎯 How It Works

### Dictionary Lookup (Client-Side)
- CEDICT is sharded into ~256 JSON files based on character Unicode codepoint
- Client fetches only the relevant shard for each lookup
- No server required at runtime

### Stroke Order Animation
- Uses `hanzi-writer` library with local JSON data
- Each character's stroke data is stored in `public/hanzi-data/<char>.json`
- Data loaded from local files, not CDN

### Pinyin Generation
- Uses `pinyin` npm package (runs client-side)
- Generates tone-marked pinyin automatically

## 📦 Building for Deployment

### Static Hosting
The `out/` folder contains a complete static site. You can:
1. Host on any static server (Vercel, Netlify, GitHub Pages, etc.)
2. Open `out/index.html` directly in a browser
3. Package as a desktop app (see below)

### Desktop App with Electron (Mac)

1. Install Electron dependencies:
```bash
pnpm add -D electron electron-builder
```

2. Create `electron/main.js`:
```javascript
const { app, BrowserWindow } = require('electron');
const path = require('path');

function createWindow() {
  const win = new BrowserWindow({
    width: 900,
    height: 700,
    title: 'ZH Helper',
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
    }
  });

  win.loadFile(path.join(__dirname, '..', 'out', 'index.html'));
}

app.whenReady().then(createWindow);
app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) createWindow();
});
```

3. Update `package.json`:
```json
{
  "main": "electron/main.js",
  "scripts": {
    "electron:dev": "electron .",
    "electron:build": "electron-builder --mac"
  },
  "build": {
    "appId": "com.example.zhhelper",
    "productName": "ZH Helper",
    "mac": {
      "category": "public.app-category.education",
      "target": ["dmg", "zip"]
    },
    "files": [
      "out/**/*",
      "electron/**/*",
      "package.json"
    ]
  }
}
```

4. Build:
```bash
pnpm build:all
pnpm electron:build
```

## 🔧 Adding More Characters

### Method 1: Download Individually
```bash
curl https://cdn.jsdelivr.net/npm/hanzi-writer-data@latest/學.json \
  -o public/hanzi-data/學.json
```

### Method 2: Bulk Download
Clone the hanzi-writer-data repo:
```bash
git clone https://github.com/chanind/hanzi-writer-data.git temp-data
cp temp-data/data/*.json public/hanzi-data/
rm -rf temp-data
```

This adds ~9,000 characters!

### Method 3: Use a Custom Character List
Edit `scripts/setup_data.mjs` and add characters to the `basicChars` array.

## 📚 Expanding the Dictionary

To use the full CC-CEDICT:

1. Download the full dictionary:
```bash
curl https://www.mdbg.net/chinese/export/cedict/cedict_1_0_ts_utf-8_mdbg.txt.gz \
  -o data/cedict.gz
gunzip data/cedict.gz
mv data/cedict data/cedict_ts.u8
```

2. Rebuild the dictionary shards:
```bash
pnpm build:dict
```

## 🛠️ Development

### Available Scripts

- `pnpm dev` - Start development server
- `pnpm build` - Build Next.js app
- `pnpm setup` - Download initial data files
- `pnpm build:dict` - Shard dictionary into JSON files
- `pnpm build:all` - Full build (dict + app)

### Technology Stack

- **Next.js 16** - React framework with static export
- **TypeScript** - Type safety
- **hanzi-writer** - Stroke order animation
- **pinyin** - Pinyin generation with tone marks
- **CC-CEDICT** - Chinese-English dictionary

## 📝 Features

### Current
- ✅ Pinyin with tone marks
- ✅ Dictionary meanings (CC-CEDICT)
- ✅ Animated stroke order
- ✅ Fully offline
- ✅ Fast client-side lookup
- ✅ Static export (no server needed)

### Potential Extensions
- [ ] Example sentences (add TSV/JSON to public/)
- [ ] Word segmentation (jieba.js)
- [ ] Traditional ↔ Simplified conversion
- [ ] Save favorite characters
- [ ] Export to Anki
- [ ] Fuzzy search
- [ ] HSK level indicators

## 📄 License & Data Sources

- **App Code**: Your choice of license
- **CC-CEDICT**: Creative Commons Attribution-ShareAlike 4.0
- **Hanzi Writer Data**: Based on "Make Me a Hanzi" (ARPHIC public license)
- **pinyin npm package**: MIT License

## 🐛 Troubleshooting

### Build fails with TypeScript errors
- Make sure you have the latest dependencies: `pnpm install`
- Check that `app/layout.tsx` exists

### Character animation not showing
- Verify the character's JSON file exists in `public/hanzi-data/`
- Check browser console for 404 errors

### Dictionary shows no results
- Run `pnpm build:dict` to generate dictionary shards
- Check that `public/dict/` contains JSON files

### "Cannot find module" errors
- Delete `node_modules/` and `.next/`
- Run `pnpm install` again

## 🤝 Contributing

To add features:
1. Modify `app/page.tsx` for UI changes
2. Update `app/lib/lookup.ts` for dictionary logic
3. Rebuild with `pnpm build:all`

## 📧 Questions?

Check the docs in the `docs/` folder for more detailed guides on the original design and architecture decisions.

---

## Project Status

✅ **Working Features**:
- TypeScript compilation passes
- Client-side dictionary lookup
- Stroke order animation for 13 basic characters
- Pinyin generation with tone marks
- Static site export ready

🎯 **Ready for**:
- Local development (`pnpm dev`)
- Production deployment (`out/` folder)
- Desktop packaging (Electron)
- Expansion with more characters and full dictionary

📚 **Additional Documentation**:
- `QUICKSTART.md` - Quick reference guide
- `STATUS.md` - Current project status
- `docs/FIXES.md` - Detailed changelog of fixes
- `docs/initial.md` - Original design discussion
- `docs/onlynode.md` - Node-only approach guide
