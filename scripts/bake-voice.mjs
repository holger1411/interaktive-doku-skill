#!/usr/bin/env node
// Bake the narrator track locally with Piper TTS.
//
// For every shot: apply the pronunciation lexicon, split into sentences,
// synthesise each sentence with Piper, join them with a pause after each,
// clean up and normalise the sound with ffmpeg, write one .m4a per shot,
// and record each clip's duration (seconds) in a JSON file. The film uses
// these durations to set shot lengths, so re-run this after every text change.
//
// Usage:
//   node bake-voice.mjs --script src/film/shots.js --model voices/de_DE-thorsten-high.onnx \
//     [--lexicon src/film/lexicon.json] [--out public/voice] [--durations src/film/durations.json] \
//     [--only 01,w2] [--pause 0.5] [--length-scale 1.1]
//
// Requires: uvx (from uv), ffmpeg and ffprobe on PATH. The voice model needs its
// .onnx.json config next to it.

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { loadScript, loadLexicon, applyLexicon, splitSentences, parseArgs } from './narration.mjs';

const args = parseArgs(process.argv.slice(2));
if (!args.script || !args.model) {
  console.error('Usage: node bake-voice.mjs --script <shots.js|narration.json> --model <voice.onnx> [--lexicon lexicon.json] [--out dir] [--durations file.json] [--only id,id] [--pause 0.5] [--length-scale 1.1]');
  process.exit(1);
}

const outDir = path.resolve(args.out ?? 'public/voice');
const durationsFile = path.resolve(args.durations ?? 'src/film/durations.json');
const pause = Number(args.pause ?? 0.5);          // seconds of silence after each sentence
const lengthScale = String(args['length-scale'] ?? '1.1'); // >1 speaks slower; 1.1 suited a documentary pace
const only = args.only ? new Set(args.only.split(',')) : null;

const shots = await loadScript(args.script);
const lexicon = loadLexicon(args.lexicon);
fs.mkdirSync(outDir, { recursive: true });
fs.mkdirSync(path.dirname(durationsFile), { recursive: true });
const durations = fs.existsSync(durationsFile) ? JSON.parse(fs.readFileSync(durationsFile, 'utf8')) : {};
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'voice-'));

function synthesise(text, wavFile) {
  // Piper reads the text from stdin and writes a WAV file.
  execFileSync('uvx', ['--from', 'piper-tts', 'piper', '-m', args.model, '--length-scale', lengthScale, '-f', wavFile], {
    input: text,
    stdio: ['pipe', 'ignore', 'pipe'],
  });
}

function joinAndEncode(wavFiles, outFile) {
  // Pad each sentence with silence, concatenate, then: cut rumble below 70 Hz,
  // compress gently, and normalise loudness so all clips sound equally loud.
  const pads = wavFiles.map((_, i) => `[${i}:a]apad=pad_dur=${pause}[a${i}];`).join('');
  const chain = wavFiles.map((_, i) => `[a${i}]`).join('');
  const filter = `${pads}${chain}concat=n=${wavFiles.length}:v=0:a=1,highpass=f=70,acompressor=threshold=-20dB:ratio=2.5:attack=8:release=160,loudnorm=I=-17:TP=-1.5`;
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', ...wavFiles.flatMap(w => ['-i', w]), '-filter_complex', filter, '-ar', '44100', '-c:a', 'aac', '-b:a', '96k', outFile]);
}

function duration(file) {
  const out = execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', file]);
  return Number(Number(String(out).trim()).toFixed(2));
}

let done = 0;
try {
  for (const shot of shots) {
    if (only && !only.has(shot.id)) continue;
    const sentences = splitSentences(shot.say);
    if (!sentences.length) continue;
    const wavs = sentences.map((sentence, i) => {
      const wav = path.join(tmp, `${shot.id}-${i}.wav`);
      synthesise(applyLexicon(sentence, lexicon), wav);
      return wav;
    });
    const outFile = path.join(outDir, `${shot.id}.m4a`);
    joinAndEncode(wavs, outFile);
    durations[shot.id] = duration(outFile);
    console.log(`${shot.id.padEnd(6)} ${String(sentences.length).padStart(2)} sentences  ${durations[shot.id].toFixed(2)} s`);
    done++;
  }
} finally {
  // Write what was baked so far, even if a later shot failed.
  fs.writeFileSync(durationsFile, JSON.stringify(durations, null, 1) + '\n');
  fs.rmSync(tmp, { recursive: true, force: true });
}

const total = Object.values(durations).reduce((a, b) => a + b, 0);
console.log(`${done} clips written to ${outDir}`);
console.log(`Durations in ${durationsFile}, narration total ${(total / 60).toFixed(1)} min`);
