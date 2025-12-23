# Warp Screenwriting Assistant

An AI-powered screenwriting tool with industry-standard formatting, Claude AI suggestions, branching/versioning, and Google Drive sync.

## Features

- ✅ **Industry-Standard Formatting** - Automatic screenplay formatting
- ✅ **Smart Keyboard Shortcuts** - Tab to cycle, Enter for smart next element
- ✅ **PDF Import/Export** - Import scripts, export to industry-standard PDF
- ✅ **AI Suggestions** - Claude-powered dialogue, scene, and plot suggestions
- ✅ **Branching** - Create alternate story versions
- ✅ **Autosave** - Automatic local saving with IndexedDB
- ✅ **Google Drive Sync** - Optional cloud backup
- ✅ **Dark Mode** - Light, dark, or system themes
- ✅ **PWA** - Install as a desktop app

## Quick Start

```bash
npm install
npm run dev
```

Open http://localhost:5173

## Configuration

### Anthropic Claude API (optional)
1. Settings → AI Panel
2. Enter your API key from https://console.anthropic.com

### Google Drive (optional)
1. Settings → Google Drive Setup
2. Enter Client ID: `304300913402-n3phdt3bi6u4967nke6m9kcsrono4gb2.apps.googleusercontent.com`
3. Sign in to authorize

## Keyboard Shortcuts

- `⌘ 1-6` - Switch element types
- `Tab` - Cycle elements
- `Enter` - Smart next element
- `⌘ Enter` - New character

## Tech Stack

React 18 • TypeScript • Vite • TipTap • Tailwind CSS v4 • Zustand • Dexie • Claude API • Google OAuth
