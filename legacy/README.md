# Legacy: v0.1 sprite-sheet pipeline

Everything in this folder belongs to the **first** version of Pixel Agent, which
normalized upscaled PNG sprite sheets into 1x atlases. The current engine
(v0.2+) composites every character procedurally from code — nothing here is
loaded at runtime, and no file in `src/`, `studio/` or `index.html` references it.

| Path | What it is |
| --- | --- |
| `pipeline/normalize_sprites.py` | The old sprite normalizer (needs `numpy` + `Pillow`, not a runtime dependency) |
| `assets/` | Atlases and per-character PNGs produced by that pipeline |
| `sample/` | The reference sprite sheets the six presets were matched against |

Kept for provenance and reference art only. Safe to delete if you do not need it.

`normalize_sprites.py` resolves its default `--out assets/sprites` relative to the
working directory, so run it from this folder if you ever need to regenerate the
old atlases: `python3 pipeline/normalize_sprites.py sample/image_02.png --out assets/sprites`.
