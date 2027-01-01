<h1 align="center">Pixel Agent</h1>

<p align="center">
  <strong>Modular 16-bit chibi RPG pixel engine &amp; Web Component <code>&lt;pixel-agent&gt;</code> không phụ thuộc thư viện ngoài</strong><br/>
  Mọi tư thế, kiểu tóc, trang phục, phụ kiện và hiệu ứng đều được lắp ghép trực tiếp bằng code trên lưới 24×28 — không cần sprite sheet, không cần build, không cần dependency.
</p>

<p align="center">
  <a href="https://github.com/luandnh/pixel-agent/blob/main/LICENSE"><img src="https://img.shields.io/badge/license-MIT-yellow.svg" alt="License: MIT"/></a>
  <a href="https://github.com/luandnh/pixel-agent/actions/workflows/ci.yml"><img src="https://github.com/luandnh/pixel-agent/actions/workflows/ci.yml/badge.svg" alt="CI"/></a>
  <img src="https://img.shields.io/badge/dependencies-0-brightgreen.svg" alt="Zero Dependencies"/>
  <img src="https://img.shields.io/badge/canvas-24x28%2016--bit-blueviolet.svg" alt="24x28 16-bit"/>
  <img src="https://img.shields.io/badge/tests-26%20passing-success.svg" alt="26 tests"/>
</p>

<p align="center">
  <a href="https://pixel-agent-sandy.vercel.app"><strong>▶ Studio live — pixel-agent-sandy.vercel.app</strong></a>
  &nbsp;·&nbsp;
  <a href="README.md">Read in English</a>
</p>

![Pixel Agent — 8 preset có sẵn, 8/9 trạng thái, 0 KB ảnh sprite](docs/screenshots/presets.png)

![9 trạng thái animation cùng chạy — idle, walk-right, walk-left, working, thinking, celebrate, alert, error, sleeping](docs/screenshots/agent-demo.gif)

<sub>9 trạng thái animation, engine render trực tiếp ở 3× (24 khung, vòng lặp 2,4 giây). Chi tiết ở mục [Trạng thái animation](#trạng-thái-animation).</sub>

## Mục lục

- [Điểm nổi bật](#điểm-nổi-bật)
- [Chạy nhanh](#chạy-nhanh)
- [Deploy](#deploy)
- [Studio](#studio)
- [Nhúng `<pixel-agent>`](#nhúng-pixel-agent)
- [Thuộc tính hỗ trợ](#thuộc-tính-hỗ-trợ)
- [API JavaScript](#api-javascript)
- [Tùy biến giao diện](#tùy-biến-giao-diện)
- [Công thức dùng nhanh](#công-thức-dùng-nhanh)
- [Cách engine hoạt động](#cách-engine-hoạt-động)
- [Trạng thái animation](#trạng-thái-animation)
- [Định dạng xuất](#định-dạng-xuất)
- [Hành vi runtime & hiệu năng](#hành-vi-runtime--hiệu-năng)
- [Khả năng tiếp cận](#khả-năng-tiếp-cận-a11y)
- [Trình duyệt hỗ trợ](#trình-duyệt-hỗ-trợ)
- [Cấu trúc dự án](#cấu-trúc-dự-án)
- [Kiểm thử](#kiểm-thử)
- [Legacy](#legacy)
- [Câu hỏi thường gặp](#câu-hỏi-thường-gặp)
- [Lộ trình](#lộ-trình)
- [Đóng góp](#đóng-góp)
- [Giấy phép](#giấy-phép)

## Điểm nổi bật

- **Không có ảnh sprite nào.** Không sprite sheet, atlas hay file ảnh. Nhân vật lắp từ 12 layer pixel bằng code, giữ sắc nét ở 3×, 5× hay 8× nhờ `image-rendering: pixelated`. (Trang studio có tự host 3 font chữ nhỏ — xem bên dưới — nhưng bản thân engine chỉ cần thư mục `src/`.)
- **Dải màu 16-bit hue-shifted.** Truyền màu hex bất kỳ, `src/palette.js` sinh dải 5 sắc độ (sáng ngả ấm, tối ngả lạnh, viền có sắc độ) thay vì pha đen/trắng bệt màu. Màu sai rơi về mặc định chứ không hoá đen.
- **Vô hạn agent nhất quán.** 8 preset có sẵn, tùy biến từng layer, hoặc dùng chuỗi `seed` (ID agent, tên session, hostname) — cùng seed luôn ra cùng nhân vật.
- **Cắm vào stack nào cũng được.** Là custom element chuẩn: HTML thuần, React, Next.js, Vue, Svelte, Electron, Tauri, browser extension.
- **Không ngốn CPU khi chạy nhiều.** Mọi instance dùng chung một vòng `requestAnimationFrame`, agent ngoài khung hình ngừng vẽ nhờ `IntersectionObserver`, `prefers-reduced-motion: reduce` chỉ vẽ một khung tĩnh.
- **Có sẵn bộ exporter.** Animated GIF89a (LZW thuần JS), PNG sprite sheet, pixel-vector SVG và JSON — tạo ngay trong trình duyệt.
- **Có test thật.** 26 test `node:test` với mock canvas và decoder GIF viết độc lập, chạy CI trên Node 22.

## Chạy nhanh

Không cần `npm install`, không bundler, không bước build — các module là ES module thuần nạp thẳng từ đĩa.

```bash
npm run dev   # python3 -m http.server 8765  →  http://localhost:8765
npm test      # node --test                   →  26 test, không dependency
```

## Deploy

Studio là site tĩnh — không cần server, không cần build runtime:

```bash
npm run build     # → dist/  (index.html, studio/, src/, robots.txt — 22 file, 264 KB)
npm run preview   # build rồi serve dist/ tại http://localhost:8765
```

**Vercel.** Studio đang chạy tại **[pixel-agent-sandy.vercel.app](https://pixel-agent-sandy.vercel.app)** (deploy bằng `vercel --prod`). Repo đã có sẵn `vercel.json`, nên chỉ cần import repo trong dashboard Vercel là chạy với cấu hình mặc định (framework *Other*, build `node scripts/build-dist.mjs`, output `dist/`), hoặc deploy bằng CLI:

```bash
npx vercel          # deploy bản preview
npx vercel --prod   # deploy production
```

`.vercelignore` giữ `tests/`, `legacy/`, `docs/`, `types/` và các file Markdown ngoài bản upload, nên deployment chỉ phục vụ 22 file runtime. Đã kiểm trên bản build: `/tests/...`, `/legacy/...`, `/README.md` trả 404 còn `/`, `/studio/*`, `/src/*` trả 200.

**Mọi static host** khác đều dùng được — trỏ vào `dist/` sau khi `npm run build`: nginx, Cloudflare Pages, GitHub Pages, S3 + CDN. Yêu cầu duy nhất là file `.js` được serve đúng MIME JavaScript (host nào cũng làm đúng).

## Studio

`index.html` là workbench 3 tab, dùng đúng engine mà thư viện xuất ra. Giao diện mang đúng tinh thần giấy-mực của [luandnh.com](https://luandnh.com) và FivBuk — nền giấy ấm `#faf8f3`, mực `#14181d`, một màu nhấn gạch `#b8412b`, serif Newsreader + sans Be Vietnam Pro + mono JetBrains Mono (tự host, subset latin + tiếng Việt) — và logo rái cá/chữ L của Luân ở góc trên.

| Composer & layer inspector | Seed gallery |
| --- | --- |
| [![Modular studio](docs/screenshots/studio.png)](docs/screenshots/studio.png) | [![Seed gallery](docs/screenshots/gallery.png)](docs/screenshots/gallery.png) |
| Chọn preset, nhập seed, hoặc chỉnh 12 layer; inspector bật/tắt layer theo thời gian thực; dải 13 pose render lại mỗi lần đổi; nút export cho ra GIF / PNG / SVG / JSON. | 16 agent nhất quán sinh từ tiền tố, đổi state hàng loạt; bấm vào thẻ để đưa vào composer. |

| Virtual office |
| --- |
| ![Virtual office](docs/screenshots/office.png) |
| 6 agent sống trong phòng 320×180 sort theo trục y, với 6 kịch bản (Sprint Coding, Deep Research, Ship Release, Prod Alert, Nap / Break, Free Roam), bubble khi click và các widget dashboard nhúng thử. |

## Nhúng `<pixel-agent>`

```html
<script type="module" src="./src/pixel-agent.js"></script>

<!-- 1. Dùng Preset có sẵn -->
<pixel-agent
  preset="dev-headphones"
  state="working"
  scale="4"
  bubble="Đang phân tích repo...">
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

Thuộc tính layer cụ thể luôn thắng `preset` và `seed`, nên có thể bắt đầu từ preset rồi đổi đúng một thứ (`preset="lead-silver" hair-color="#3b82f6"`).

Nếu cài package cục bộ (`npm pack` hoặc dependency dạng `file:`), map `exports` cho phép:

```js
import 'pixel-agent';                       // tự đăng ký <pixel-agent>
import { PixelAgentEngine } from 'pixel-agent';
import { renderModularAgent } from 'pixel-agent/engine';
import { exportAnimatedGIF } from 'pixel-agent/exporter';
import { makeHueShiftedRamp } from 'pixel-agent/palette';
```

> Package hiện để `private: true` (chưa publish npm). Cài qua thư mục, `npm pack` hoặc import ESM trực tiếp đều chạy ngay; muốn publish thì bỏ `private` sau khi giữ được tên.

## Thuộc tính hỗ trợ

| Thuộc tính | Giá trị / mô tả |
| --- | --- |
| `preset` | `dev-headphones`, `coder-green`, `scholar-glasses`, `explorer-hat`, `lead-silver`, `chill-pink`, `cyber-mage`, `lab-scientist` |
| `seed` | Chuỗi bất kỳ. Cùng seed → cùng nhân vật |
| `skin` | `porcelain`, `fair`, `warm`, `golden`, `tan`, `bronze`, `deep` |
| `hair` / `hair-color` | `messy`, `neat`, `spiky`, `bob`, `long`, `parted`, `ponytail`, `curly` + màu hex |
| `eyes` / `iris-color` | `classic`, `sparkle`, `calm`, `focused`, `cheerful` + màu hex |
| `outfit` / `outfit-color` | `hoodie`, `sweater`, `jacket`, `shirt`, `overalls`, `labcoat`, `robe` + màu hex |
| `pants-color` / `shoes-color` | Màu hex |
| `face-acc` | `none`, `glasses`, `round-glasses`, `shades`, `bandaid` |
| `headgear` | `none`, `headphones`, `straw-hat`, `cap`, `beanie`, `crown`, `halo`, `cat-ears` |
| `held-item` | `none`, `book`, `badge`, `coffee`, `wand`, `sprout` |
| `state` | `idle`, `walk-right`, `walk-left`, `working`, `thinking`, `celebrate`, `alert`, `error`, `sleeping`. Alias `walking` → `walk-right`; state lạ rơi về `idle` kèm 1 cảnh báo console |
| `scale` | Hệ số phóng đại nguyên, kẹp 1–32 (mặc định `5` → 120×230 px) |
| `fps-multiplier` | Hệ số tốc độ animation (mặc định `1`) |
| `bubble` | Chữ bong bóng thoại. Render bằng `textContent`, đọc qua `aria-live="polite"` |
| `no-shadow`, `no-fx` | Cờ boolean tắt layer bóng / FX trạng thái |

Đổi thuộc tính là phản ứng ngay: `el.setAttribute('state', 'error')`, `el.setState('working', 'Đang index…')` hoặc `el.setVisibleLayers({ fx: false })`.

## API JavaScript

```js
import {
  PixelAgentEngine,
  generateAgentFromSeed,
  renderModularAgent,
  renderIsolatedLayer,
  resolveStateAnim,
  CANVAS_W, CANVAS_H, HEADROOM,
  PRESET_CHARACTERS, STATE_ANIMATIONS, STATE_ALIASES,
} from './src/pixel-agent.js';

const engine = new PixelAgentEngine(canvas, {
  config: generateAgentFromSeed('research-agent-07'), // hoặc PRESET_CHARACTERS['cyber-mage'].config
  state: 'thinking',
  scale: 4,
  fpsMultiplier: 1,
  showShadow: true,
  showFx: true,
});

engine.setOptions({ state: 'celebrate', fpsMultiplier: 1.5 });
engine.getResolvedState();            // 'celebrate' (đã áp alias, lạ -> 'idle')
engine.getCurrentPose();              // 'react_0'
engine.captureFrames('state');        // chu kỳ animation hiện tại, mỗi frame 24×46
engine.captureFrames('sheet');        // 13 pose chuẩn, 24×46 (không bao giờ bị cắt)
engine.captureFrames('single');       // 1 frame cho exporter SVG
engine.stop();                        // ngắt khỏi ticker chung (start() để bật lại)
engine.destroy();                     // dừng + ngắt observer
```

Hàm dùng độc lập (không cần element):

| Hàm | Mục đích |
| --- | --- |
| `renderModularAgent(ctx, options, pose, tick)` | Vẽ 1 pose lên context `24×46` |
| `renderIsolatedLayer(ctx, layerId, config, pose, state, tick)` | Vẽ 1 layer riêng (layer inspector dùng) |
| `generateAgentFromSeed(seed)` | `AgentConfig` nhất quán từ chuỗi bất kỳ |
| `resolveStateAnim(state)` | `{ state, anim, known }` — xử lý alias + fallback |
| `makeHueShiftedRamp(hex)` | Dải 5 sắc độ `{ h, l, m, d, o }` (có cache) |
| `encodeAnimatedGIFBytes(framesRGBA, w, h, fps)` | Encoder GIF89a thuần JS, không cần DOM |
| `quantizeFrames(framesRGBA)` | `{ palette, colorTableBits, indexedFrames, uniqueColors }` |

Khai báo TypeScript cho toàn bộ API công khai nằm ở [`types/index.d.ts`](types/index.d.ts).

## Tùy biến giao diện

Shadow tree chỉ mở 2 phần, không rò rỉ gì thêm:

```css
pixel-agent::part(canvas) {
  border-radius: 10px;
  background: #101828;
  box-shadow: 0 6px 18px rgb(0 0 0 / 35%);
}

pixel-agent::part(bubble) {
  background: #0f172a;
  color: #e2e8f0;
  border-color: #38bdf8;
  font-family: ui-sans-serif, system-ui, sans-serif;
}
```

Kích thước điều khiển bằng `scale` (số nguyên): canvas đúng `24 × scale` nhân `46 × scale` CSS pixel, nên pixel luôn vuông ở mọi mức zoom.

## Công thức dùng nhanh

**React / Next.js (client component)**

```tsx
'use client';

export function AgentChip({ seed, state = 'working', bubble }: { seed: string; state?: string; bubble?: string }) {
  return <pixel-agent seed={seed} state={state} scale={3} bubble={bubble} />;
}
```

Module an toàn khi import lúc SSR, nhưng element chỉ vẽ trong browser: nạp `pixel-agent.js` (hoặc `import 'pixel-agent'`) từ client component hay `useEffect`.

**Svelte / Vue** — tương tự: nạp module một lần (hoặc import ở client entry) rồi dùng `<pixel-agent ...>` như thẻ bình thường; thuộc tính tự cập nhật.

**Điều khiển agent theo sự kiện thật**

```js
const el = document.querySelector('pixel-agent');

events.on('run:start', () => el.setState('working', 'Đang chạy test…'));
events.on('run:pass',  () => el.setState('celebrate', '26/26 xanh'));
events.on('run:fail',  () => el.setState('error', 'Lint failed'));
events.on('idle',      () => el.setState('sleeping', ''));
```

**Render nhiều agent cho nhẹ**

```js
list.innerHTML = agents
  .map((a) => `<pixel-agent seed="${a.id}" state="${a.state}" scale="3"></pixel-agent>`)
  .join('');
```

Mọi thẻ cùng tham gia một vòng animation và ngừng vẽ khi cuộn khỏi khung hình — hàng chục chip trong list vẫn nhẹ.

**Render ngoài trình duyệt**

```js
import { encodeAnimatedGIFBytes } from './src/exporter.js';
import { CANVAS_W, CANVAS_H } from './src/modular-engine.js';

// frames: mỗi frame là Uint8ClampedArray RGBA, lấy từ bất kỳ canvas impl nào
const gif = encodeAnimatedGIFBytes(frames, CANVAS_W, CANVAS_H, 7);
```

## Cách engine hoạt động

**Lưới.** Nhân vật được lắp trên lưới logic `24×28` cộng `18px` headroom phía trên (`24×46`), đủ chỗ cho vương miện, halo, tai mèo, vật cầm tay và FX — kể cả ở khung nhảy. Buffer vẽ ở 1× rồi blit theo bội số nguyên với `imageSmoothingEnabled = false`.

**12 layer, Z-order cố định** (`LAYER_DEFS`):

| # | Layer | Nguồn | Vẽ gì |
| ---: | --- | --- | --- |
| 01 | `shadow` | `fx.js` | Bóng đổ, thu nhỏ khi nhân vật nhấc chân |
| 02 | `backHair` | `hair.js` | Tóc phía sau vai (`bob`, `long`, `ponytail`) |
| 03 | `legs` | `body-poses.js` | Quần & giày theo tư thế |
| 04 | `body` | `body-poses.js` | Cổ, tay, bàn tay (gõ phím, đánh tay, giơ tay) |
| 05 | `outfit` | `outfits.js` | Trang phục gốc + chi tiết riêng của từng outfit |
| 06 | `head` | `body-poses.js` | Đầu chibi, tai, má hồng (thẳng & 3/4 nghiêng) |
| 07 | `face` | `face.js` | Mắt & miệng, biểu cảm theo state |
| 08 | `frontHair` | `hair.js` | Mái & đỉnh tóc, khớp cả góc thẳng và nghiêng |
| 09 | `faceAcc` | `accessories.js` | Kính, kính tròn, kính râm, băng dán má |
| 10 | `headgear` | `accessories.js` | Tai nghe, mũ rơm, mũ lưỡi trai, beanie, vương miện, halo, tai mèo |
| 11 | `heldItem` | `accessories.js` | Sách, thẻ tên, cốc cà phê, đũa phép, mầm cây |
| 12 | `fx` | `fx.js` | Laptop + tia code, mây suy nghĩ, dấu check + pháo giấy, `!`, `X`, `Zzz` |

**Tư thế.** 13 pose chuẩn (`idle_0`, `idle_1`, `idle_blink`, `walk_right_0/1/2`, `walk_left_0/1/2`, `work_0/1`, `react_0/1`) tạo 9 state animation; `walk_left_*` là ảnh gương của `walk_right_*`. Chuyển động đều bằng số nguyên: thở 1px, bước pass nhấc 1px, nhảy react 2px, rung lỗi 1px — không nhoè subpixel.

**Màu.** `makeHueShiftedRamp(hex)` chuyển màu hex bất kỳ thành 5 token (`h` highlight, `l` light, `m` mid, `d` shadow, `o` outline), sáng dịch về vàng ấm, tối dịch về chàm; tóc trắng/bạc dùng viền xám bạc mềm thay vì viền tối. Ramp được cache (có giới hạn), nên chi phí màu mỗi frame chỉ là tra Map.

**Seed.** `generateAgentFromSeed('agent-42')` hash chuỗi (FNV-1a) thành PRNG Mulberry32 rồi chọn da, tóc, màu tóc, mắt, trang phục, màu áo, quần, giày và 3 slot phụ kiện — nhất quán qua reload và qua máy khác nhau.

**Preset.**

| Preset | Nhân vật | Vai trò |
| --- | --- | --- |
| `dev-headphones` | Alex | Full-Stack Engineer |
| `coder-green` | Minh | Systems Architect |
| `scholar-glasses` | Linh | Knowledge Analyst |
| `explorer-hat` | Kai | Web Explorer |
| `lead-silver` | Nova | Orchestrator |
| `chill-pink` | Mika | UI / UX Designer |
| `cyber-mage` | Rune | Prompt Wizard |
| `lab-scientist` | Dr. Ada | Eval Scientist |

## Trạng thái animation

![Dải trạng thái animation](docs/screenshots/agent-demo.gif)

| State | FPS | Frame | Chuyển động | FX |
| --- | ---: | --- | --- | --- |
| `idle` | 5 | `idle_0` ×5, `idle_1` ×2, `idle_blink` ×1 | Thở 1px + chớp mắt tự nhiên | Bóng đổ |
| `walk-right` | 8 | `walk_right_0/1/2/1` | Chu kỳ 4 bước, bước pass nhấc 1px | Bóng đổ |
| `walk-left` | 8 | `walk_left_0/1/2/1` | Gương ngang chính xác | Bóng đổ |
| `working` | 7 | `work_0/1` | Hai tay gõ luân phiên + đầu nhịp | Laptop mini màn hình nhấp nháy + tia code |
| `thinking` | 3 | `idle_0/1` | Thở chậm | Mây suy nghĩ với dấu ... chạy |
| `celebrate` | 7 | `react_0/1/0/idle_0` | Giơ tay + nhảy bật | Badge check xanh + pháo giấy |
| `alert` | 8 | `react_0/1` | Giơ tay + nhảy, mắt mở to, miệng mở | Biển `!` vàng |
| `error` | 8 | `react_0/0/idle_0` | Rung ±1px, mắt `X X` | Badge `X` đỏ |
| `sleeping` | 2 | `idle_blink` ×2, `idle_1` | Nhắm mắt, thở chậm | Chữ `Zzz` bay lên |

Alias: `walking`/`walk` → `walk-right`, `work` → `working`, `think` → `thinking`, `sleep` → `sleeping`. Giá trị lạ rơi về `idle` và chỉ cảnh báo một lần cho mỗi state lạ.

## Định dạng xuất

| Định dạng | Bạn nhận được | Ghi chú |
| --- | --- | --- |
| **Animated GIF89a** | Animation của state hiện tại, mặc định 4× | LZW thuần JS, index 0 trong suốt, vòng lặp NETSCAPE, disposal 2, delay làm tròn theo centisecond (7 fps → 140 ms) |
| **PNG sprite sheet** | 13 pose chuẩn, nền trong suốt, 2× (`48×92`/frame) | Mỗi frame dùng trọn lưới `24×46` nên không cắt mũ/halo |
| **Pixel vector SVG** | Frame hiện tại, 8× | `<rect>` gom theo hàng ngang, `shape-rendering="crispEdges"`, `rgba()` cho phần bán trong suốt |
| **JSON** | Config + preset + metadata state | Tiện để lưu hoặc dựng lại nhân vật |

Palette trong GIF: chính xác (không mất màu) khi ≤ 255 màu đục — mọi nhân vật procedural đều nằm dưới ngưỡng này — và median-cut trọng số khi nhiều hơn, thay cho việc cắt cụt palette làm hỏng ảnh nhiều màu như trước.

```js
const [single] = el.engine.captureFrames('single');
exportPixelSVG(single, 'agent.svg', 8);
await exportSpriteSheetPNG(el.engine.captureFrames('sheet'), 'agent-sheet.png', 2);
exportAnimatedGIF(el.engine.captureFrames('state'), 7, 'agent.gif', 4);
```

## Hành vi runtime & hiệu năng

- **Một ticker duy nhất.** Mọi `PixelAgentEngine` dùng chung một vòng `requestAnimationFrame`; thêm agent thứ 50 không sinh thêm vòng nào.
- **Cổng hiển thị.** `IntersectionObserver` đánh dấu canvas ngoài khung hình và bỏ qua việc vẽ cho tới khi cuộn lại vào.
- **Giảm chuyển động.** Với `prefers-reduced-motion: reduce` (hoặc `respectReducedMotion: false` để bỏ qua) engine vẽ một khung rồi dừng; thay đổi có hiệu lực ngay.
- **Cấu hình gộp.** Mặc định layer merge một lần, ramp màu được cache, và chỉ khi đổi frame mới vẽ lại (idle vẽ 5 lần/giây chứ không phải 60).

Đo trên Chromium headless, không GPU, Node 22:

| Phép đo | Giá trị |
| --- | --- |
| `renderModularAgent` ở 1× | 0,27 – 0,34 ms/frame |
| Render + blit 5× | ~0,71 ms/frame được vẽ |
| 21 agent idle (trang studio) | ≈ 3,6% một nhân CPU |
| Kích thước engine (`src/`, 10 file ESM) | 97 KB thô / 24,7 KB gzip |
| Trang studio, tải lạnh | 19 request, 115 KB trên đường truyền (brotli, tính cả font) |

Đây là số đo thực tế, không phải cam kết — chi phí tăng tuyến tính theo số agent hiển thị và FPS của chúng.

## Khả năng tiếp cận (a11y)

- `<canvas>` bên trong có `role="img"` và `aria-label` động ("Pixel agent Alex (Dev), state: working").
- Bong bóng thoại là `role="status" aria-live="polite"`, render bằng `textContent` — bubble chứa `<b>hi</b>` sẽ hiện đúng ký tự đó.
- `prefers-reduced-motion: reduce` tắt chuyển động frame và animation bong bóng.
- Studio dùng `<label>` thật, nút layer có `aria-pressed` kèm badge ON/OFF, nút nào cũng có nhãn.

## Trình duyệt hỗ trợ

Mọi trình duyệt evergreen có ES modules, custom elements v1, Canvas 2D, `Blob`/`URL.createObjectURL`, `canvas.toBlob`: Chrome/Edge 90+, Firefox 90+, Safari 15+. `IntersectionObserver` và `matchMedia` được feature-detect nên môi trường không có vẫn vẽ được (chỉ không tự dừng/không giảm chuyển động). Không hỗ trợ IE11.

## Cấu trúc dự án

```text
pixel-agent/
├── index.html                    # Vỏ Studio (nạp studio/fonts.css, studio/studio.css, studio/studio.js)
├── studio/
│   ├── studio.css                # Theme giấy-mực + CSS giao diện Studio
│   ├── fonts.css                 # @font-face cho 3 font tự host
│   ├── fonts/                    # Newsreader, Be Vietnam Pro, JetBrains Mono (woff2, OFL)
│   ├── logo.svg                  # Logo rái cá + chữ L (cũng là favicon)
│   └── studio.js                 # Composer, layer inspector, seed gallery, virtual office
├── src/
│   ├── palette.js                # Sinh dải màu 5 sắc độ hue-shifted (có cache) + PRNG theo seed
│   ├── modular-engine.js         # Lắp ghép 12 layer, 8 preset, resolveStateAnim(), seeds
│   ├── pixel-agent.js            # <pixel-agent> + PixelAgentEngine (ticker chung, SSR-safe)
│   ├── exporter.js               # Xuất GIF89a / PNG sheet / SVG / JSON + quantizer
│   └── layers/
│       ├── body-poses.js         # Đầu, thân, tay, chân & giày theo tư thế
│       ├── hair.js               # 8 kiểu tóc (sau, trước, nghiêng)
│       ├── outfits.js            # 7 kiểu trang phục
│       ├── face.js               # 5 kiểu mắt + biểu cảm theo state
│       ├── accessories.js        # Face Acc, Headgear, Held Prop
│       └── fx.js                 # Bóng, laptop, mây suy nghĩ, pháo giấy, !, X, Zzz
├── tests/
│   ├── grid.test.mjs             # Grid vuông vắn, token palette, số lượng, seed, parse màu
│   ├── bounds.test.mjs           # Không bao giờ vẽ ra ngoài canvas 24×46
│   ├── exporter.test.mjs         # Round-trip GIF, quantization, SVG, kích thước PNG
│   ├── engine.test.mjs           # Ticker chung, visibility, reduced motion, alias state
│   └── helpers/                  # Mock canvas 2D + decoder GIF độc lập
├── types/index.d.ts              # Khai báo kiểu cho API công khai
├── docs/
│   ├── MODULAR_STUDIO_BRIEF.md   # Brief thiết kế gốc
│   └── screenshots/              # Ảnh dùng cho README, chụp từ studio thật
├── legacy/                       # Pipeline sprite v0.1, atlas, ảnh mẫu
└── .github/workflows/ci.yml      # npm test trên Node 22
```

## Kiểm thử

```bash
npm test
```

Bộ test chạy trên `node:test`, không phụ thuộc gì:

- **`grid.test.mjs`** — mọi grid layer vuông vắn, chỉ dùng token palette đã khai báo, rộng ≤ 24px; số lượng trong docs/preset khớp với code; 2.000 seed chỉ sinh id hợp lệ.
- **`bounds.test.mjs`** — vẽ mọi preset × pose, và mọi headgear × held item × frame state, khẳng định **0** lần vẽ ra ngoài canvas `24×46` (đây là test bắt lỗi headroom 14px cũ và sprite sheet bị cắt).
- **`exporter.test.mjs`** — decode chính output GIF bằng decoder độc lập (`tests/helpers/gif-decoder.mjs`) rồi so từng pixel; thử tràn dictionary/clear code với 16k pixel noise 200 màu; kiểm quantization median-cut khi > 255 màu vẫn có sai số chặn; kiểm rect SVG gom hàng và kích thước PNG sheet.
- **`engine.test.mjs`** — 3 engine chỉ đăng ký 1 vòng rAF; engine ẩn không tiến frame; reduced motion đứng yên; `walking` → `walk-right`; state lạ chỉ cảnh báo 1 lần; `scale` bị kẹp; `captureFrames` giữ trọn lưới cho cả 3 scope.

CI (`.github/workflows/ci.yml`) chạy `npm test` trên Node 22 cho mọi push vào `main` và mọi pull request.

## Legacy

`legacy/` giữ bộ công cụ sprite-sheet thời v0.1: `pipeline/normalize_sprites.py` (cần `numpy` + `Pillow`), các atlas nó sinh ra, và ảnh mẫu gốc mà 6 preset được dựng theo. Không file nào trong `src/`, `studio/` hay `index.html` tham chiếu tới — chỉ để lưu nguồn gốc, không dùng lúc runtime. Xem [`legacy/README.md`](legacy/README.md).

## Câu hỏi thường gặp

**Có thật là 0 KB asset không?**
Với engine thì đúng — file duy nhất cần lúc runtime là các ES module trong `src/` (24,7 KB sau gzip). Trang studio thêm 6 file woff2 font chữ (86 KB, SIL OFL) để dùng chung typography với luandnh.com/FivBuk; engine không hề nạp chúng. PNG trong `legacy/`, `docs/screenshots/` và `studio/logo.svg` là tài liệu/thương hiệu.

**Sao lưới là 24×28 mà không phải 16×16 hay 32×32?**
24×28 đủ cho mặt chibi 12px với 3px tóc hai bên, cộng đầu 13 hàng + thân 9 hàng + chân 6 hàng; buffer `24×46` thêm 18px headroom cho mũ, halo và FX.

**Thêm kiểu tóc hay trang phục mới thế nào?**
Thêm một grid ASCII (`.`, khoảng trắng và token `O D M L H`) vào `src/layers/hair.js` hoặc `outfits.js`, đăng ký id vào danh sách style, rồi chạy `npm test` — test grid và bounds sẽ báo ngay nếu hàng lệch, token ngoài palette hay vẽ ra ngoài canvas.

**Dùng được trong Node không có canvas không?**
Renderer cần 2D context, nhưng `encodeAnimatedGIFBytes`, `quantizeFrames`, `generateAgentFromSeed`, `makeHueShiftedRamp`, `resolveStateAnim` là hàm thuần chạy ở đâu cũng được — bộ test hoạt động theo cách đó.

**Sao ảnh 300 màu của tôi xuất GIF lại hơi khác?**
GIF chỉ có 256 mục palette (tính cả màu trong suốt), nên trên 255 màu đục sẽ bị quantization bằng median-cut. Nhân vật procedural luôn dưới ngưỡng nên xuất không mất màu.

**Đã publish npm chưa?**
Chưa — `package.json` cố ý để `private: true`. Cài cục bộ (`npm pack`, dependency `file:`) và import ESM trực tiếp dùng được ngay.

## Lộ trình

- Publish npm (giữ tên, thêm bundle export).
- Thêm pose (ngồi, vẫy tay, chỉ trỏ) và vật cầm tay đổi theo hướng nhìn.
- Theme palette tùy chọn (dark/neon) phủ lên các ramp hue-shifted.
- CLI render GIF/SVG từ seed mà không cần mở studio.

## Đóng góp

Xem [CONTRIBUTING.md](CONTRIBUTING.md) và [AGENTS.md](AGENTS.md). PR nhỏ, tập trung, kèm test luôn được hoan nghênh; giữ `src/` là ES module không dependency.

## Giấy phép

[MIT](LICENSE)
