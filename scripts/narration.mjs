// Shared helpers for the narration scripts: load the script and the lexicon,
// split text into sentences, and replace names with raw phonemes for Piper.

import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

// A narration script is a list of { id, say } objects. It can come from
// - a JSON file: [{ "id": "01", "say": "..." }, ...] or { "shots": [...] }
// - a JS module exporting SHOTS, shots or a default array (e.g. src/film/shots.js)
// Extra fields (camera, subtitles, ...) are ignored here.
export async function loadScript(file) {
  const abs = path.resolve(file);
  let data;
  if (/\.(mjs|js)$/.test(abs)) {
    const mod = await import(pathToFileURL(abs).href);
    data = mod.SHOTS ?? mod.shots ?? mod.default;
  } else {
    data = JSON.parse(fs.readFileSync(abs, 'utf8'));
    if (!Array.isArray(data)) data = data.shots;
  }
  if (!Array.isArray(data)) throw new Error(`${file}: expected an array of { id, say }`);
  for (const s of data) {
    if (typeof s.id !== 'string' || typeof s.say !== 'string') {
      throw new Error(`${file}: every entry needs a string "id" and a string "say" (got ${JSON.stringify(s).slice(0, 80)})`);
    }
  }
  return data;
}

// The lexicon maps a written name to IPA phonemes, e.g. { "Duke of York": "djˈuːk əv jˈɔɾk" }.
// Keys starting with "_" are treated as comments.
export function loadLexicon(file) {
  if (!file) return {};
  const raw = JSON.parse(fs.readFileSync(path.resolve(file), 'utf8'));
  return Object.fromEntries(Object.entries(raw).filter(([k]) => !k.startsWith('_')));
}

const escapeRegExp = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Replace every lexicon name with a Piper raw-phoneme block [[ ... ]].
// Two details matter, both found the hard way:
// - Piper drops a punctuation mark that follows a [[ ]] block directly, so the
//   comma or full stop is moved inside the block ("York." -> "[[ jˈɔɾk. ]]").
// - Longer names go first, so "Duke of York" wins over a separate "York" entry.
// Word boundaries are Unicode-aware, so names like "Ålesund" or "Étienne" match too.
export function applyLexicon(text, lexicon) {
  const names = Object.keys(lexicon).sort((a, b) => b.length - a.length);
  let out = text;
  for (const name of names) {
    const re = new RegExp(`(?<![\\p{L}\\p{N}])${escapeRegExp(name)}(?![\\p{L}\\p{N}])([,.:;!?]?)`, 'gu');
    out = out.replace(re, (_, punct) => `[[ ${lexicon[name]}${punct} ]]`);
  }
  return out;
}

// Split narration into sentences. Each sentence is synthesised on its own and
// followed by a fixed pause. Without this, a sentence that starts with a [[ ]]
// block runs into the previous one with no pause.
// Write numbers as words in the narration text: "26. Dezember" would be split
// after the ordinal dot, and the voice may read digits in an unexpected way.
export function splitSentences(text) {
  return text.split(/(?<=[.!?])\s+/).map(s => s.trim()).filter(Boolean);
}

// Minimal argument parser: --key value, --flag, and positional arguments.
export function parseArgs(argv, flags = []) {
  const args = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (!a.startsWith('--')) { args._.push(a); continue; }
    const key = a.slice(2);
    if (flags.includes(key)) args[key] = true;
    else args[key] = argv[++i];
  }
  return args;
}
