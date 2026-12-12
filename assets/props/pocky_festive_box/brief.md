# Model Brief — Pocky Festive Delight Box (`pocky_festive_box.glb`)

เอกสารบรีฟและสเปกของโมเดล [`pocky_festive_box.glb`](./pocky_festive_box.glb) ตามมาตรฐาน [`Manual.md`](../../../Manual.md) โดยถอดพื้นผิวด้านหน้าจริงจากภาพถ่ายต้นฉบับและสร้างภาพ Reference ตาม [`Prompt.md`](../../../Prompt.md)

## แบบฟอร์มบรีฟโมเดล (Filled Brief)
- **Model ID:** `pocky_festive_box`
- **ชื่อโมเดล / ชื่อไฟล์:** [`pocky_festive_box.glb`](./pocky_festive_box.glb)
- **หมวดหมู่ & บทบาทในเกม:** `props` — พร็อปสินค้าวางชั้นวาง / หยิบถือได้ (Retail Snack Prop)
- **สไตล์ & วัสดุหลัก:** Photo-Textured Low-Poly Retail Packaging — กล่องกระดาษแข็งลบมุม (Beveled Cardboard `roughness: 0.42`, `metallic: 0.0`) พร้อมลายกราฟิกจริงโทนม่วงอินดิโก-เบอร์รีและตัวอักษรทอง (`Pocky Festive Delight Limited Edition`) ฝัง UV Texture Atlas `1024×1024` ([`texture.jpg`](./texture.jpg))
- **ขนาดจริงที่ส่งออก (W × H × D):** `0.090m × 0.162m × 0.026m` (`Scale = 1, 1, 1`)
- **สเปกไฟล์ & โครงสร้าง:** `104 tris` / `2 meshes` / `155.4 KB`
- **ตำแหน่ง Origin / Pivot:** กึ่งกลางฐานล่างสุด `(0, 0, 0)` (วางแนบชั้นวาง `Y = 0`), ด้านหน้าหัน `+Z`
- **ชิ้นส่วนย่อย (Sub-meshes):**
  - `box_body` (`92 tris`) — ตัวกล่องกระดาษแข็งพร้อมขอบลบมุมโค้งมน 2 สเต็ป
  - `top_flap` (`12 tris`) — ฝาพับด้านบนกล่องแยกชิ้นสำหรับแอนิเมชันเปิดกล่องหรือจัดแสงขอบ
- **ไฟล์ภาพ Ref แนบ:**
  - Mode A (ภาพเดี่ยวเฉียง 3/4): [`ref_3q.png`](./ref_3q.png)
  - Mode B (แผ่น Turnaround 4 มุม): [`ref_turnaround.png`](./ref_turnaround.png)
- **สคริปต์สร้าง `.glb`:** [`generate_glb.mjs`](./generate_glb.mjs) → ส่งออก [`pocky_festive_box.glb`](./pocky_festive_box.glb)

## การนำไปใช้ในเกม (via `models.json`)
```json
{
  "id": "pocky_festive_box",
  "source": "assets/props/pocky_festive_box/pocky_festive_box.glb",
  "target": "assets/models/props/pocky_festive_box.glb"
}
```
