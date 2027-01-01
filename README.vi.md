<h1 align="center">Pixel Agent</h1>

<p align="center">
  <strong>Modular 16-bit Chibi RPG Pixel Engine &amp; Web Component <code>&lt;pixel-agent&gt;</code> không phụ thuộc thư viện ngoài</strong>
</p>

<p align="center">
  <a href="https://github.com/luandnh/pixel-agent/blob/main/LICENSE"><img src="https://img.shields.io/badge/license-MIT-yellow.svg" alt="License: MIT"/></a>
  <img src="https://img.shields.io/badge/dependencies-0-brightgreen.svg" alt="Zero Dependencies"/>
  <img src="https://img.shields.io/badge/canvas-24x28%2016--bit-blueviolet.svg" alt="24x28 16-bit"/>
</p>

<p align="center">
  <a href="https://github.com/luandnh/pixel-agent/blob/main/README.md">Read in English</a>
</p>

Hệ thống nhân vật AI Agent phong cách **Chibi RPG 16-bit** xây dựng hoàn toàn theo hướng **Modular Pixel Engine (Lắp ghép Layer)** — không cần ảnh ngoài, không cần bundler, chạy trực tiếp bằng ES Modules chuẩn trình duyệt.

## Điểm nổi bật

- **0 KB ảnh ngoài**: Toàn bộ nhân vật, tư thế, biểu cảm, trang phục, phụ kiện và FX đều lắp ghép sắc nét trên lưới chuẩn **`24×28` pixel gốc** (+ `18px` headroom cho mũ/halo/FX → `24×46`).
- **Hue-Shifted 16-bit Color Ramps**: Tự động sinh 5 sắc độ đổ bóng chuẩn pixel-art (bóng ngả lạnh, sáng ngả ấm, viền tối có sắc độ) từ bất kỳ mã màu hex nào; màu không hợp lệ rơi về mặc định thay vì thành đen.
- **Vô hạn Agent**: 8 Preset có sẵn, tùy biến tự do **12 layer độc lập**, hoặc **sinh nhất quán theo `seed`** (tên/ID agent).
- **Zero-Dependency Web Component (`<pixel-agent>`)**: Nhúng thẳng vào HTML, React, Next.js, Vue, Electron, Tauri, Extension...
- **Không ngốn CPU**: mọi instance dùng chung một vòng `requestAnimationFrame`, agent ngoài khung hình ngừng vẽ (IntersectionObserver), và `prefers-reduced-motion: reduce` chỉ render một khung tĩnh.
- **Xuất đa định dạng ngay trên trình duyệt**: **Animated GIF89a**, **Sprite Sheet PNG**, **Pixel Vector SVG**, và **JSON**.

## Chạy Studio cục bộ

Không cần cài đặt thư viện hay bước build:

```bash
npm run dev   # python3 -m http.server 8765
# Mở http://localhost:8765

npm test      # node --test — 26 test, không cần dependency
```

## Cách nhúng `<pixel-agent>` vào dự án khác

```html
<script type="module" src="./src/pixel-agent.js"></script>

<!-- 1. Dùng Preset có sẵn -->
<pixel-agent
  preset="dev-headphones"
  state="working"
  scale="4"
  bubble="Đang phân tích...">
</pixel-agent>

<!-- 2. Lắp ghép Modular tùy chỉnh bằng thuộc tính -->
<pixel-agent
  skin="warm"
  hair="spiky"
  hair-color="#8b5cf6"
  eyes="sparkle"
  outfit="robe"
  outfit-color="#4f63e7"
  face-acc="round-glasses"
  headgear="halo"
  held-item="wand"
  state="celebrate"
  scale="4">
</pixel-agent>

<!-- 3. Tự sinh nhân vật nhất quán từ bất kỳ ID agent nào -->
<pixel-agent
  seed="research-agent-07"
  state="thinking"
  scale="4">
</pixel-agent>
```

### Thuộc tính hỗ trợ

| Thuộc tính | Giá trị / Mô tả |
| --- | --- |
| `preset` | `dev-headphones`, `coder-green`, `scholar-glasses`, `explorer-hat`, `lead-silver`, `chill-pink`, `cyber-mage`, `lab-scientist` |
| `seed` | Chuỗi bất kỳ — sinh nhân vật nhất quán (`generateAgentFromSeed`) |
| `skin` | `porcelain`, `fair`, `warm`, `golden`, `tan`, `bronze`, `deep` |
| `hair` / `hair-color` | `messy`, `neat`, `spiky`, `bob`, `long`, `parted`, `ponytail`, `curly` + màu hex |
| `eyes` / `iris-color` | `classic`, `sparkle`, `calm`, `focused`, `cheerful` + màu hex |
| `outfit` / `outfit-color` | `hoodie`, `sweater`, `jacket`, `shirt`, `overalls`, `labcoat`, `robe` + màu hex |
| `pants-color` / `shoes-color` | Màu hex |
| `face-acc` | `none`, `glasses`, `round-glasses`, `shades`, `bandaid` |
| `headgear` | `none`, `headphones`, `straw-hat`, `cap`, `beanie`, `crown`, `halo`, `cat-ears` |
| `held-item` | `none`, `book`, `badge`, `coffee`, `wand`, `sprout` |
| `state` | `idle`, `walk-right`, `walk-left`, `working`, `thinking`, `celebrate`, `alert`, `error`, `sleeping` (alias `walking` → `walk-right`; state lạ rơi về `idle` kèm 1 cảnh báo console) |
| `scale` | Hệ số phóng đại nguyên, kẹp trong 1–32 (mặc định 5) |
| `fps-multiplier` | Hệ số tốc độ animation (mặc định 1) |
| `bubble` | Chữ bong bóng thoại (dùng `textContent`, đọc được qua `aria-live`) |
| `no-shadow`, `no-fx` | Cờ tắt layer bóng / FX trạng thái |

## API JavaScript

```js
import {
  PixelAgentEngine, generateAgentFromSeed, renderModularAgent,
  resolveStateAnim, CANVAS_W, CANVAS_H, HEADROOM, PRESET_CHARACTERS,
} from './src/pixel-agent.js';
import {
  exportAnimatedGIF, exportSpriteSheetPNG, exportPixelSVG,
  encodeAnimatedGIFBytes, quantizeFrames,
} from './src/exporter.js';

const engine = new PixelAgentEngine(canvas, {
  config: generateAgentFromSeed('research-agent-07'),
  state: 'thinking',
  scale: 4,
});
engine.setOptions({ state: 'celebrate' });
engine.captureFrames('state');   // chu kỳ animation hiện tại, mỗi frame 24×46
engine.captureFrames('sheet');   // 13 pose chuẩn, 24×46 (không bị cắt)
engine.captureFrames('single');  // 1 frame cho export SVG
engine.destroy();                // ngắt khỏi ticker + observer dùng chung
```

- `renderModularAgent(ctx, options, pose, tick)` / `renderIsolatedLayer(ctx, layerId, config, pose, state, tick)`
- `resolveStateAnim(state)` → `{ state, anim, known }`
- `encodeAnimatedGIFBytes(framesRGBA, width, height, fps)` — encoder GIF89a thuần JS (không cần DOM); palette chính xác khi ≤ 255 màu, median-cut trọng số khi nhiều hơn.
- `quantizeFrames(framesRGBA)` → `{ palette, colorTableBits, indexedFrames, uniqueColors }`
- `canvasToPixelSVG(canvas, displayScale)` — gom pixel theo hàng thành `<rect>`.

Người dùng TypeScript có sẵn khai báo kiểu ở `types/index.d.ts` (`package.json` khai báo `exports` cho `"."`, `"./engine"`, `"./exporter"`, `"./palette"`, `"./layers/*"`).

## Khả năng tiếp cận (a11y)

- `<canvas>` bên trong có `role="img"` + `aria-label` mô tả preset/seed và state hiện tại.
- Bong bóng thoại nằm trong vùng `aria-live="polite"`, không bao giờ chèn HTML.
- `prefers-reduced-motion: reduce` tắt chuyển động frame và animation bong bóng.
- Studio dùng `<label>` thật, nút layer có `aria-pressed` và badge ON/OFF rõ ràng.

## Định dạng xuất

| Định dạng | Ghi chú |
| --- | --- |
| Animated GIF89a | LZW thuần JS, trong suốt, lặp vô hạn; 7 fps → delay 14 centisecond |
| PNG Sprite Sheet | 13 pose trên lưới `24×46` (2x = `48×92`/frame) |
| Pixel Vector SVG | `<rect>` gom theo hàng ngang, `shape-rendering="crispEdges"` |
| JSON | Cấu hình hiện tại + metadata |

## Cấu trúc dự án

```text
pixel-agent/
├── index.html                    # Vỏ Studio (nạp studio/studio.css + studio/studio.js)
├── studio/
│   ├── studio.css                # CSS giao diện Studio
│   └── studio.js                 # Logic: composer, layer inspector, seed gallery, virtual office
├── src/
│   ├── palette.js                # Bộ sinh dải màu 16-bit hue-shifted (có cache) + PRNG theo seed
│   ├── modular-engine.js         # Bộ lắp ghép 12 layer theo Z-order + 8 Preset + resolveStateAnim()
│   ├── pixel-agent.js            # <pixel-agent> Web Component + PixelAgentEngine (ticker chung, SSR-safe)
│   ├── exporter.js               # Xuất GIF89a / PNG sheet / SVG / JSON + median-cut quantizer
│   └── layers/
│       ├── body-poses.js         # Đầu chibi, thân, tay, chân & giày (front, walk-a/pass/b, work-a/b, react)
│       ├── hair.js               # 8 kiểu tóc (back-hair, front-bangs & side-profile)
│       ├── outfits.js            # 7 kiểu trang phục
│       ├── face.js               # 5 kiểu mắt + biểu cảm theo trạng thái
│       ├── accessories.js        # 3 slot độc lập: Face Acc, Headgear, Held Prop
│       └── fx.js                 # Bóng đất, laptop mini, mây ..., check + pháo giấy, !, X, Zzz
├── tests/                        # node:test — grid, bounds, exporter (decoder GIF riêng), engine
├── types/index.d.ts              # Khai báo kiểu cho API công khai
├── docs/MODULAR_STUDIO_BRIEF.md  # Tài liệu thiết kế & kiến trúc Studio
├── legacy/                       # Pipeline sprite v0.1 + atlas + ảnh mẫu (không dùng lúc runtime)
└── .github/workflows/ci.yml      # npm test trên Node 22
```

## Đóng góp

Xem [CONTRIBUTING.md](CONTRIBUTING.md) và [AGENTS.md](AGENTS.md) để biết hướng dẫn đóng góp.

## Giấy phép

[MIT](LICENSE)
