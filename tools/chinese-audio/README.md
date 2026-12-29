# Audio build for chinese-game

Set `GAME` (chinese-game folder), `CMN` (clone of github.com/hugolpz/audio-cmn) and `WORK` (scratch folder). `WORK` needs, from the k2-fsa/sherpa-onnx releases, `vits-melo-tts-zh_en` and `sherpa-onnx-paraformer-zh-small-2024-03-09`, plus the npm package `cedict-json` unpacked in `ced/`, and a `clips/` folder. Python needs numpy and onnxruntime; ffmpeg must have libmp3lame.

From `WORK`: `node plan.mjs cedict.json` (source per word), `make.py 0..3` (clips + speech-recognition check), `fix.py 0..3` (retry failures), `node order.mjs`, `pack.py` (writes `audio/`), `final.py 0..3` (check the packed files), `strict.py 0..3` (rebuild synthetic words that fail after compression), then `pack.py` again.
