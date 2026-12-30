# CallShield browser demo

Serve this directory from localhost or HTTPS. Launch locally with python -m http.server 8080 --bind 127.0.0.1 and visit http://127.0.0.1:8080/. For two screens, use two tabs with the same browser profile and origin. The incident desk reads local storage, which is shared with anyone using that profile. Clear the desk after use.

The five audio fingerprints reference prepared English notes. There are no audio files included. For unfamiliar clips use manual timed text or the optional browser Whisper download using Transformers.js on jsDelivr and model files on Hugging Face. The browser version does not connect to Ollama or an actual police network. Use the Windows kit for local Qwen, USB and the Android demo.

## Reset
Choose Reset during import, playback, after a call, on the recordings screen or at the incident desk. Confirm to stop work and reopen the empty recordings screen. Cancel to continue. Reset affects this tab only. Saved reports may contain transcript text. Use Clear demo history separately at the incident desk to remove those reports from this browser profile.

## Vercel
Use this folder as the project root with the Other framework preset. Serve the static files directly with no build command. Keep recordings and local model files out of the repository.

## Architecture

CallShield combines multilingual speech recognition, time-aligned evidence, contextual warning rules and a local incident dashboard. The static browser edition runs audio playback and analysis on the user's device; it does not upload recordings to an application server. Optional Whisper inference uses Transformers.js and ONNX Runtime Web (WASM), with a first-use model download. SHA-256 fingerprints identify five prepared recordings for deterministic demonstrations. The JavaScript detection engine combines authority claims, isolation, legal threats, payment demands and OTP requests into escalating risk levels.

The separate Windows/Android prototype uses a local Qwen SLM for semantic classification; the source is in the sibling local folder. Browser Whisper is speech recognition, not Qwen inference. Incident reports are simulated, not police submissions.

## Reset verification checklist

- Import a recording with timed text, start playback, and cancel Reset: playback should resume if previously playing.
- Confirm Reset during playback or transcription: the page reloads into an empty recording list.
- Flag a call, then reset: the incident report should remain in the incident desk.
- Clear demo history explicitly: saved reports should disappear.
- Open two tabs on the same origin: reports are shared, imported recordings are not.

This is a prototype; warnings are not a guarantee of fraud detection. Use anonymised recordings and clear local reports after demonstrations.

## Built-in audio for evaluators

Click **Try demo audio · no upload** on the landing screen. Two fictional,
synthetic English WAV files ship with the website. No microphone, recording
upload, speech-model download or account is required.

| Sample | Expected result |
| --- | --- |
| Synthetic scam call | Authority claim → legal threat → isolation → critical risk → payment demand; an incident is saved locally. |
| Synthetic legitimate call | No automatic warning or incident report. |

Each sample uses a pre-aligned transcript whose phrase timestamps correspond to
the actual WAV. The audio playback drives those timestamps. This tests timed
playback, detection and local incident reporting; it does not benchmark speech
recognition accuracy. The same WAV can be imported through the ordinary
recording workflow with Whisper to test transcription separately.

**Run detector self-test** checks both audio transcripts plus sample Hindi and
Telugu payment phrases. The editable Transcript Lab also accepts Hindi and
Telugu. There are no Hindi or Telugu audio files in this initial demo.
From the repository root run `python verify.py` (Python and Node.js);
`node test-demo.cjs` checks the shipped WAV structure, timing and risk progression.
The synthetic English voices were produced with FFmpeg's Flite filter.
