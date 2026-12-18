"""Print the phonemes a Piper voice would speak for each input line.

Reads a JSON list of strings on stdin, writes JSON to stdout:
  {"lines": [[phoneme, ...], ...], "known": [phoneme, ...]}
"known" lists every phoneme the model has an id for; anything else is dropped.

Run it through uv so the piper-tts package is available:
  echo '["Das ist ein Test."]' | uvx --from piper-tts python phonemize.py voice.onnx

It is normally called by check-phonemes.mjs, not by hand.
"""

import json
import sys

try:  # the package was renamed from "piper" to "piper_tts"; support both
    from piper_tts import PiperVoice
except ImportError:
    from piper import PiperVoice


def main() -> None:
    if len(sys.argv) != 2:
        sys.exit("usage: phonemize.py <voice.onnx>  (JSON list of strings on stdin)")
    voice = PiperVoice.load(sys.argv[1])
    lines = json.load(sys.stdin)
    out = []
    for text in lines:
        # phonemize() returns one list per sentence; flatten with a sentence marker
        sentences = voice.phonemize(text)
        flat: list[str] = []
        for i, sentence in enumerate(sentences):
            if i:
                flat.append(" | ")
            flat.extend(sentence)
        out.append(flat)
    known = sorted((voice.config.phoneme_id_map or {}).keys())
    json.dump({"lines": out, "known": known}, sys.stdout, ensure_ascii=False)


if __name__ == "__main__":
    main()
