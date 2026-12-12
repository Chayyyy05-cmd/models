# Model Brief — Pro Dual-Group Espresso Machine (`espresso_machine_pro.glb`)

เอกสารบรีฟและสเปกของโมเดล [`espresso_machine_pro.glb`](./espresso_machine_pro.glb) ตามมาตรฐาน [`Manual.md`](../../../Manual.md) และภาพ Reference จาก [`Prompt.md`](../../../Prompt.md)

## แบบฟอร์มบรีฟโมเดล (Filled Brief)
- **Model ID:** `espresso_machine_pro`
- **ชื่อโมเดล / ชื่อไฟล์:** [`espresso_machine_pro.glb`](./espresso_machine_pro.glb)
- **หมวดหมู่ & บทบาทในเกม:** `machines` — โต้ตอบ/ชงได้ (วางบนเคาน์เตอร์หลังบาร์จุด `espresso_machine`)
- **สไตล์ & วัสดุหลัก:** Stylized Low-Poly Cozy Mobile Game Art — ตัวถังสีเทาถ่านด้าน (Matte Charcoal), แผงหน้าปัดสเตนเลสขัด (Brushed Chrome), ราวอุ่นแก้วและหัวก๊อกทองเหลือง (Brushed Brass), แผงข้างและด้ามพอร์ตาฟิลเตอร์ไม้วอลนัท (Walnut Wood), โถเมล็ดกาแฟกระจกรมควันเห็นเมล็ดกาแฟคั่วเข้มด้านใน และถ้วยกาแฟเซรามิกสีขาววางเรียงด้านบน
- **ขนาดจริงที่ส่งออก (W × H × D):** `0.74m × 0.69m × 0.58m` (`Scale = 1, 1, 1`)
- **ตำแหน่ง Origin / Pivot:** กึ่งกลางฐานล่างสุด `(0, 0, 0)` (วางแนบพื้นเคาน์เตอร์ `Y = 0`), ด้านหน้าหัน `+Z`
- **ชิ้นส่วนสำคัญที่โค้ดเกมเรียกใช้:**
  - `led_status` — หลอดไฟสถานะเรืองแสงด้านหน้า เปลี่ยนสีตามสถานะเครื่องได้ (Idle = เขียว, Brewing = ส้ม, Ready = ฟ้า)
  - `portafilter_left`, `portafilter_right` — ก้านชงคู่พร้อมด้ามไม้วอลนัท
  - `bean_hopper_glass` — โถกระจกใสแยก material เพื่อความสวยงามและการไฮไลต์ขอบ
- **ไฟล์ภาพ Ref แนบ:**
  - Mode A (ภาพเดี่ยวเฉียง 3/4): [`ref_3q.png`](./ref_3q.png)
  - Mode B (แผ่น Turnaround 4 มุม): [`ref_turnaround.png`](./ref_turnaround.png)
- **สคริปต์สร้าง `.glb`:** [`generate_glb.mjs`](./generate_glb.mjs) → ส่งออก [`espresso_machine_pro.glb`](./espresso_machine_pro.glb)

## การนำไปใช้ในเกม (via `models.json`)
```json
{
  "id": "espresso_machine_pro",
  "source": "assets/machines/espresso_machine_pro/espresso_machine_pro.glb",
  "target": "assets/models/machines/espresso_machine_pro.glb"
}
```
