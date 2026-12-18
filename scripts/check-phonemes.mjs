#!/usr/bin/env node
// Dump and check what the Piper voice will actually say, before baking audio.
//
// Prints every narration sentence (after the lexicon is applied) with its
// phonemes, shows how each lexicon name would be read WITHOUT the lexicon,
// and flags problems:
//   ERROR  phoneme the model has no id for (Piper drops it silently)
//   ERROR  punctuation right after a ]] block (Piper drops it, the pause is lost)
//   WARN   lexicon phoneme that the voice never produces for ordinary text in
//          this script: the voice may not know the sound from its own language
//   WARN   digits in the narration (write numbers as words)
//   INFO   lexicon names that never occur in the script
// Exit code 1 if there is at least one ERROR.
//
// Usage:
//   node check-phonemes.mjs --script src/film/shots.js --model voices/de_DE-thorsten-high.onnx \
//     [--lexicon src/film/lexicon.json] [--names "Bey,Fraser"] [--words] [--only 01,02]
//
//   --names  extra names to show as the voice reads them (comma-separated)
//   --words  also list every capitalised word that is not at the start of a
//            sentence, with its phonemes: a quick way to spot proper names the
//            voice gets wrong. Long for German, where all nouns are capitalised.
//
// Requires: uvx (from uv). Uses phonemize.py next to this file.

import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import { loadScript, loadLexicon, applyLexicon, splitSentences, parseArgs } from './narration.mjs';

const args = parseArgs(process.argv.slice(2), ['words']);
if (!args.script || !args.model) {
  console.error('Usage: node check-phonemes.mjs --script <shots.js|narration.json> --model <voice.onnx> [--lexicon lexicon.json] [--names a,b] [--words] [--only id,id]');
  process.exit(1);
}

const here = path.dirname(fileURLToPath(import.meta.url));
const only = args.only ? new Set(args.only.split(',')) : null;
const shots = (await loadScript(args.script)).filter(s => !only || only.has(s.id));
const lexicon = loadLexicon(args.lexicon);
const RAW = /\[\[.*?\]\]/g;

// Everything that goes to the phonemiser, in one batch (loading the model is the slow part).
const sentences = shots.flatMap(s => splitSentences(s.say).map(text => ({ id: s.id, text, spoken: applyLexicon(text, lexicon) })));
const lexNames = Object.keys(lexicon);
const extraNames = args.names ? args.names.split(',').map(s => s.trim()).filter(Boolean) : [];
const words = args.words ? [...new Set(sentences.flatMap(s => s.text.split(/\s+/).slice(1)
  .map(w => w.replace(/^[^\p{L}]+|[^\p{L}]+$/gu, ''))
  .filter(w => /^\p{Lu}/u.test(w) && !lexNames.some(n => n.split(' ').includes(w)))))].sort() : [];
// Ordinary text with all raw blocks removed: tells us which sounds the voice uses natively.
const plain = shots.map(s => s.say.replace(RAW, ' ')).join(' ');

const inputs = [...sentences.map(s => s.spoken), ...lexNames, ...extraNames, ...words, plain];
const result = JSON.parse(execFileSync('uvx', ['--from', 'piper-tts', 'python', path.join(here, 'phonemize.py'), args.model], {
  input: JSON.stringify(inputs),
  stdio: ['pipe', 'pipe', 'pipe'],
  maxBuffer: 64 * 1024 * 1024,
}));
const lines = result.lines.map(p => p.join(''));
const known = new Set(result.known);
const native = new Set(result.lines.at(-1));
let k = 0;
const take = n => lines.slice(k, (k += n));
const sentPh = take(sentences.length), lexPh = take(lexNames.length), namePh = take(extraNames.length), wordPh = take(words.length);

const problems = [];
const report = (level, msg) => problems.push({ level, msg });

console.log('== Narration, as the voice will speak it ==');
let lastId = null;
sentences.forEach((s, i) => {
  if (s.id !== lastId) { console.log(`\n[${s.id}]`); lastId = s.id; }
  console.log(`  ${s.spoken}`);
  console.log(`  /${sentPh[i]}/`);
  const unknown = [...new Set(result.lines[i].filter(p => p !== ' | ' && !known.has(p)))];
  if (unknown.length) report('ERROR', `[${s.id}] phonemes the model does not know (dropped): ${unknown.join(' ')}`);
  if (/\]\][,.:;!?]/.test(s.spoken)) report('ERROR', `[${s.id}] punctuation directly after ]] is dropped by Piper; move it inside the block: ${s.spoken}`);
  const handWritten = (s.text.match(RAW) ?? []).join('').replace(/\[\[|\]\]/g, '');
  const foreignHere = [...new Set([...handWritten.normalize('NFD')].filter(c => c.trim() && !/[,.:;!?]/.test(c) && !native.has(c)))];
  if (foreignHere.length) report('WARN', `[${s.id}] hand-written [[ ]] block uses ${foreignHere.join(' ')}, which never occurs in the ordinary narration; the voice may not know it.`);
  if (/\d/.test(s.text)) report('WARN', `[${s.id}] digits in narration, write numbers as words: ${s.text}`);
});

if (lexNames.length) {
  console.log('\n== Lexicon: without lexicon -> with lexicon ==');
  const allText = shots.map(s => s.say).join(' ');
  lexNames.forEach((name, i) => {
    console.log(`  ${name.padEnd(24)} /${lexPh[i]}/  ->  /${lexicon[name]}/`);
    const foreign = [...new Set([...lexicon[name].normalize('NFD')].filter(c => c.trim() && !native.has(c)))];
    if (foreign.length) report('WARN', `lexicon "${name}": ${foreign.join(' ')} never occurs in the ordinary narration; the voice may not know it. Listen, or use a native sound.`);
    if (!new RegExp(`(?<![\\p{L}\\p{N}])${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\p{L}\\p{N}])`, 'u').test(allText)) report('INFO', `lexicon "${name}" does not occur in the script`);
  });
}

if (extraNames.length) {
  console.log('\n== Names as the voice reads them ==');
  extraNames.forEach((n, i) => console.log(`  ${n.padEnd(24)} /${namePh[i]}/${lexicon[n] ? '  (in lexicon)' : ''}`));
}

if (words.length) {
  console.log('\n== Capitalised words (check proper names) ==');
  words.forEach((w, i) => console.log(`  ${w.padEnd(24)} /${wordPh[i]}/`));
}

console.log('\n== Problems ==');
if (!problems.length) console.log('  none');
for (const p of problems) console.log(`  ${p.level.padEnd(5)} ${p.msg}`);
console.log(`\n${sentences.length} sentences in ${shots.length} shots, ${lexNames.length} lexicon entries.`);
process.exit(problems.some(p => p.level === 'ERROR') ? 1 : 0);
