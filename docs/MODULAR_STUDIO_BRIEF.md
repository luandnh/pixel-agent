# Modular Pixel Studio — Technical & Product Brief

## 1. Tổng quan

**Modular Pixel Studio** là hệ thống tạo, kiểm thử và xuất nhân vật AI Agent phong cách **Chibi RPG 16-bit** xây dựng hoàn toàn theo kiến trúc **Modular Pixel Engine (Lắp ghép Layer bằng code)**.

- **Không phụ thuộc ảnh ngoài (`0 KB` bitmap assets)**: Mọi nhân vật, tư thế, phụ kiện và hiệu ứng đều được lắp ghép trực tiếp trên lưới pixel chuẩn.
- **Nhẹ & không phụ thuộc thư viện (Zero-Dependency)**: Toàn bộ engine gồm 10 file ES Module trong `src/` kèm bộ test `node:test` và studio tách riêng `studio/studio.{css,js}`, hỗ trợ SSR-safe, dùng được ngay trong HTML thuần, React, Next.js, Vue, Electron hoặc Browser Extension.
- **Sắc nét tuyệt đối ở mọi độ phóng đại**: Vẽ trên buffer gốc `24×28` (+ `18px` headroom cho mũ/vương miện/FX = `24×46`) rồi phóng đại nguyên lần bằng `imageSmoothingEnabled = false` và `image-rendering: pixelated`.
- **Vô hạn biến thể**: Hỗ trợ đồng thời **8 Preset sẵn có**, **tùy biến từng layer**, và **tự sinh nhất quán từ chuỗi `seed`** (ví dụ ID hoặc tên agent).

---

## 2. Kiến trúc Modular 12 Layer

Mọi khung hình được bộ lắp ghép ([src/modular-engine.js](src/modular-engine.js)) tổng hợp theo đúng thứ tự Z-order từ dưới lên trên:

| Thứ tự | Layer ID | Mô tả | Nguồn |
|---:|---|---|---|
| 01 | `shadow` | Bóng đổ pixel dưới chân (tự thu nhỏ khi nhân vật nhảy) | `src/layers/fx.js` |
| 02 | `backHair` | Phần tóc rơi phía sau vai (`bob`, `long`, `ponytail`) | `src/layers/hair.js` |
| 03 | `legs` | Quần & giày theo từng tư thế (`front`, `walk-a/pass/b`, `react`) | `src/layers/body-poses.js` |
| 04 | `body` | Cổ, cánh tay & bàn tay (nhịp gõ phím, đánh tay đi bộ, giơ tay) | `src/layers/body-poses.js` |
| 05 | `outfit` | Trang phục cơ sở + chi tiết phủ (túi áo, dây rút, cà vạt, tạp dề...) | `src/layers/outfits.js` |
| 06 | `head` | Đầu chibi bo tròn, tai, má hồng (góc thẳng & góc nghiêng 3/4) | `src/layers/body-poses.js` |
| 07 | `face` | Mắt & miệng, tự đổi biểu cảm theo trạng thái runtime | `src/layers/face.js` |
| 08 | `frontHair` | Mái & đỉnh tóc khớp cả góc thẳng lẫn góc nghiêng | `src/layers/hair.js` |
| 09 | `faceAcc` | Phụ kiện khuôn mặt (kính, kính tròn, kính râm, băng dán má) | `src/layers/accessories.js` |
| 10 | `headgear` | Mũ & đội đầu (tai nghe, mũ rơm, mũ lưỡi trai, beanie, vương miện...) | `src/layers/accessories.js` |
| 11 | `heldItem` | Vật phẩm cầm tay / đeo cổ (sách, thẻ tên, cốc cà phê, đũa phép, mầm cây) | `src/layers/accessories.js` |
| 12 | `fx` | Hiệu ứng trạng thái (mini laptop, đám mây `...`, tick xanh, `!`, `X`, `Zzz`) | `src/layers/fx.js` |

### Hệ thống màu 16-bit Hue-Shifted (`src/palette.js`)
Thay vì làm tối/sáng bằng cách pha đen hoặc trắng gây bệt màu, hàm `makeHueShiftedRamp(hex)` tự động chuyển đổi bất kỳ mã màu hex nào sang dải **5 sắc độ**:
- `h` (highlight) & `l` (light): dịch nhẹ hue về tông ấm (vàng/kem).
- `m` (midtone): màu gốc.
- `d` (shadow) & `o` (outline): dịch nhẹ hue về tông lạnh (chàm/tím đậm); riêng tóc trắng/bạc tự dùng viền xám bạc mềm để giữ độ trong trẻo.

---

## 3. Danh mục Thành phần & Preset

| Nhóm | Số lượng | Chi tiết |
|---|---:|---|
| **Presets** | 8 | 6 nhân vật tái dựng mẫu (`dev-headphones`, `coder-green`, `scholar-glasses`, `explorer-hat`, `lead-silver`, `chill-pink`) + 2 archetype mới (`cyber-mage`, `lab-scientist`) |
| **Tông da (`skin`)** | 7 | `porcelain`, `fair`, `warm`, `golden`, `tan`, `bronze`, `deep` |
| **Kiểu tóc (`hair`)** | 8 | `messy`, `neat`, `spiky`, `bob`, `long`, `parted`, `ponytail`, `curly` + màu tự do |
| **Kiểu mắt (`eyes`)** | 5 | `classic`, `sparkle`, `calm`, `focused`, `cheerful` |
| **Trang phục (`outfit`)** | 7 | `hoodie`, `sweater`, `jacket`, `shirt`, `overalls`, `labcoat`, `robe` + màu áo/quần tự do |
| **Face Accessory (`faceAcc`)** | 5 | `none`, `glasses`, `round-glasses`, `shades`, `bandaid` |
| **Headgear (`headgear`)** | 8 | `none`, `headphones`, `straw-hat`, `cap`, `beanie`, `crown`, `halo`, `cat-ears` |
| **Held Prop (`heldItem`)** | 6 | `none`, `book`, `badge`, `coffee`, `wand`, `sprout` |

---

## 4. State Machine & Hệ thống Animation

Mỗi nhân vật được sinh tự động **13 canonical poses** (`idle_0`, `idle_1`, `idle_blink`, `walk_right_0/1/2`, `walk_left_0/1/2`, `work_0/1`, `react_0/1`), ghép thành **9 trạng thái AI Agent**:

| Trạng thái | FPS | Chuyển động & Biểu cảm | FX đi kèm |
|---|---:|---|---|
| `idle` | 5 | Nhún thở 1px + chớp mắt tự nhiên | Bóng đất |
| `walk-right` | 8 | Chu kỳ 4 bước `stride A → pass (nhấc 1px) → stride B → pass` | Bóng đất |
| `walk-left` | 8 | Đối xứng ngang 100% từ `walk-right` | Bóng đất |
| `working` | 7 | Tay luân phiên gõ + nhịp đầu tập trung | Mini laptop phát sáng + tia code |
| `thinking` | 3 | Nhịp thở chậm | Đám mây `...` nhấp nháy |
| `celebrate` | 7 | Giơ tay + nhảy bật + mắt cười `^ ^` | Huy hiệu tick xanh + pháo giấy |
| `alert` | 8 | Giơ tay + nhảy bật + mắt mở to & miệng `O` | Biển cảnh báo `!` màu vàng |
| `error` | 8 | Rung ngang ±1px + mắt `X X` | Huy hiệu `X` màu đỏ |
| `sleeping` | 2 | Nhắm mắt + thở chậm | Chữ `Zzz` bay lên |

---

## 5. Các tính năng trong Modular Pixel Studio (`index.html`)

Giao diện web Studio gồm **3 tab chính**:

1. **Tab 1 — Modular Studio & Layers**
   - **Composer Panel**: Chọn nhanh 8 Preset, bấm `Randomize`, nhập `seed` tùy ý, hoặc tùy chỉnh từng layer (da, tóc, mắt, áo, quần, 3 slot phụ kiện).
   - **Live Stage**: Xem nhân vật chạy thực tế với `<pixel-agent>`, đổi nền (`Checker` / `RPG` / `Light`), đổi 9 trạng thái, nhập bóng thoại (`bubble`), chỉnh `Scale (3x–8x)` và `Speed (0.5x–2x)`.
   - **Exploded 12-Layer Stack Inspector**: Hiển thị tách rời toàn bộ 12 layer của nhân vật hiện tại; bấm vào từng ô để bật/tắt layer trực tiếp trên sân khấu.
   - **Live 13-Frame Filmstrip**: Hiển thị toàn bộ 13 pose được render tức thời theo cấu hình đang chỉnh.
   - **Export & Embed Bar**: Xuất file trực tiếp từ trình duyệt + ô code `<pixel-agent ...>` tự động cập nhật.

2. **Tab 2 — Infinite Seed Gallery**
   - Sinh đồng loạt **16 agent độc nhất** theo tiền tố (`agent-001`…`agent-016`), đổi trạng thái hàng loạt để so sánh.
   - Bấm vào bất kỳ agent nào để mở ngay cấu hình của nó sang Tab 1 tiếp tục tùy biến.

3. **Tab 3 — Virtual Office & Widgets**
   - **Văn phòng AI ảo**: 6 agent thuần Modular (gồm preset + seeded bot) di chuyển tự do hoặc làm việc tại bàn, phản hồi theo 6 kịch bản (`Sprint Coding`, `Deep Research`, `Ship Release`, `Prod Alert!`, `Nap / Break`, `Free Roam`) và tương tác khi click vào từng nhân vật.
   - **Dashboard Status Widgets**: Mẫu thẻ trạng thái nhúng gọn (`scale="3"`) minh họa cách đưa vào AI chat/dashboard.

---

## 6. Xuất Asset & Cách nhúng

### Các định dạng xuất trực tiếp trên trình duyệt (`src/exporter.js`)
- **Animated GIF (`GIF89a`)**: Bộ mã hóa LZW thuần JS, hỗ trợ nền trong suốt và vòng lặp vô hạn; palette chính xác khi ≤ 255 màu và median-cut khi nhiều màu hơn.
- **Sprite Sheet PNG**: Dải ngang 13 frame nền trong suốt trên lưới đầy đủ `24×46` (`2x` = `48×92` mỗi frame) để mũ/halo không bị cắt.
- **Crisp Pixel Vector SVG**: Tự động gom các pixel cùng màu theo hàng ngang (`<rect>`) với `shape-rendering="crispEdges"`.
- **JSON Config**: Xuất toàn bộ cấu hình layer, seed/preset và metadata animation.

### Nhúng nhanh bằng Web Component (`src/pixel-agent.js`)

```html
<script type="module" src="./src/pixel-agent.js"></script>

<!-- Cách 1: Dùng Preset -->
<pixel-agent preset="dev-headphones" state="working" scale="4" bubble="Đang phân tích..."></pixel-agent>

<!-- Cách 2: Phối layer thủ công -->
<pixel-agent
  skin="warm" hair="spiky" hair-color="#8b5cf6"
  outfit="robe" outfit-color="#4f63e7"
  face-acc="round-glasses" headgear="halo" held-item="wand"
  state="celebrate" scale="4">
</pixel-agent>

<!-- Cách 3: Tự sinh cố định từ ID agent -->
<pixel-agent seed="worker-agent-42" state="thinking" scale="4"></pixel-agent>
```

API JavaScript trên phần tử `<pixel-agent>`:
- `el.setState(state, bubble)` — chuyển trạng thái & cập nhật bóng thoại.
- `el.setVisibleLayers({ headgear: false, fx: true })` — bật/tắt layer runtime.
- `el.engine.captureFrames('state' | 'sheet' | 'single')` — lấy các frame canvas gốc để xuất.

---

## 7. Cấu trúc thư mục & Chạy cục bộ

```text
pixel-agent/
├── index.html                  # Modular Pixel Studio (3 tabs)
├── package.json                # Script chạy dev server (npm run dev)
├── README.md                   # Hướng dẫn nhanh
├── MODULAR_STUDIO_BRIEF.md     # Tài liệu brief này
├── src/
│   ├── palette.js              # Hue-shifted 5-tone ramps & seeded PRNG
│   ├── modular-engine.js       # Bộ lắp ghép 12 layer, 8 Presets & seed generator
│   ├── pixel-agent.js          # PixelAgentEngine & <pixel-agent> Web Component
│   ├── exporter.js             # Xuất GIF89a, PNG Sprite Sheet, Pixel SVG & JSON
│   └── layers/
│       ├── body-poses.js
│       ├── hair.js
│       ├── outfits.js
│       ├── face.js
│       ├── accessories.js
│       └── fx.js
└── legacy/                     # Pipeline sprite v0.1, atlas và ảnh mẫu (không dùng lúc runtime)
```

Chạy cục bộ:
```bash
npm run dev
# Truy cập http://localhost:8765
```

---

## 8. Hướng mở rộng gợi ý
- **Thêm hướng & tư thế**: Bổ sung `walk-up` (quay lưng), `walk-down` (đi xuống) và `sit` (ngồi ghế/bàn làm việc) cho bản đồ văn phòng 2D top-down.
- **Mở rộng kho Layer**: Thêm pack phụ kiện theo chủ đề (Sci-Fi, Fantasy, Office Props), kiểu mặt/râu, hoặc pet đồng hành bay cạnh agent.
- **Đóng gói thư viện**: Bundle thành package npm (`pixel-agent`) kèm wrapper mỏng cho React/Vue và TypeScript definitions (`.d.ts`).
