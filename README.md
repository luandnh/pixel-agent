# Pixel Agent — Modular Pixel Engine

Hệ thống nhân vật AI Agent phong cách **Chibi RPG 16-bit** xây dựng hoàn toàn theo hướng **Modular Pixel Engine (Lắp ghép Layer)**:
- **0 KB ảnh ngoài**: Toàn bộ nhân vật, tư thế, biểu cảm, trang phục, phụ kiện và FX đều được lắp ghép sắc nét trên lưới chuẩn **`24×28` pixel gốc** (+ headroom FX `14px`).
- **Hue-Shifted 16-bit Color Ramps**: Tự động sinh 5 sắc độ đổ bóng chuẩn pixel-art (bóng ngả lạnh, sáng ngả ấm, viền tối có sắc độ) từ bất kỳ mã màu hex nào.
- **Vô hạn Agent**: Hỗ trợ 8 Preset có sẵn (tái dựng đủ 6 nhân vật mẫu + 2 archetype mới), tùy biến tự do 12 layer độc lập, hoặc **sinh tự động theo `seed`** (tên/ID agent).
- **Zero-Dependency Web Component** (`<pixel-agent>`): Nhúng thẳng vào HTML, React, Next.js, Vue, Electron, Extension...

## Cấu trúc dự án

```text
pixel-agent/
├── index.html                  # Modular Studio + Exploded 12-Layer Inspector + Infinite Seed Gallery + Virtual Office
├── src/
│   ├── palette.js              # Bộ sinh dải màu 16-bit hue-shifted + PRNG theo seed
│   ├── layers/
│   │   ├── body-poses.js       # Đầu chibi bo tròn, thân, tay, chân & giày (front, walk-a/pass/b, work-a/b, react)
│   │   ├── hair.js             # 8 kiểu tóc (tách riêng back-hair, front-bangs & side-profile)
│   │   ├── outfits.js          # 7 kiểu trang phục (hoodie, sweater, jacket, shirt, overalls, labcoat, robe)
│   │   ├── face.js             # 5 kiểu mắt + biểu cảm động theo trạng thái (blink, ^ ^, surprised, X X, Zzz)
│   │   ├── accessories.js      # 3 slot độc lập: Face Acc, Headgear, Held Prop
│   │   └── fx.js               # Bóng đất, laptop mini, ..., check + pháo giấy, !, X, Zzz
│   ├── modular-engine.js       # Bộ lắp ghép 12 layer theo Z-order + 8 Preset + generateAgentFromSeed()
│   ├── pixel-agent.js          # <pixel-agent> Web Component + PixelAgentEngine (SSR-safe)
│   └── exporter.js             # Xuất Animated GIF89a, Sprite Sheet PNG, Pixel Vector SVG & JSON
└── sample/                     # Ảnh mẫu tham khảo gốc
```

## Chạy Studio cục bộ

```bash
npm run dev
# Mở http://localhost:8765
```

## Cách nhúng `<pixel-agent>` vào dự án khác

```html
<script type="module" src="./src/pixel-agent.js"></script>

<!-- 1. Dùng Preset tái dựng mẫu -->
<pixel-agent preset="dev-headphones" state="working" scale="4" bubble="Đang phân tích..."></pixel-agent>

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
<pixel-agent seed="research-agent-07" state="thinking" scale="4"></pixel-agent>
```
