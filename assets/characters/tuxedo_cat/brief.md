# Model Brief — Cozy Tuxedo Cat (Standing) (`tuxedo_cat.glb`)

เอกสารบรีฟและสเปกของโมเดล [`tuxedo_cat.glb`](./tuxedo_cat.glb) ตามมาตรฐาน [`Manual.md`](../../../Manual.md) และภาพ Reference จาก [`Prompt.md`](../../../Prompt.md)

## แบบฟอร์มบรีฟโมเดล (Filled Brief)
- **Model ID:** `tuxedo_cat`
- **ชื่อโมเดล / ชื่อไฟล์:** [`tuxedo_cat.glb`](./tuxedo_cat.glb)
- **หมวดหมู่ & บทบาทในเกม:** `characters` — ตัวละครสัตว์ท่ายืน 4 ขา (Neutral Standing Pose พร้อมทำ Rig / แอนิเมชันเดิน-กระดิกหาง-หันหัวได้)
- **สไตล์ & วัสดุหลัก:** Cozy Stylized Low-Poly 3D Mobile Game Art — ขนสีดำถ่านด้าน (`#1e2026`) คู่ขนสีขาวครีม (`#f4f1ea`) (`roughness: 0.80`) พร้อมตาเหลืองเขียวรูม่านตาแนวตั้งและจมูกชมพูผิวเงา (`roughness: 0.10`) เก็บลวดลายจากภาพต้นฉบับครบถ้วน (หน้ากากดำ + สามเหลี่ยมขาวกลางหน้าผาก + จุดดำเล็กข้างจมูก + จุดดำที่ส้นเท้าหลัง + หางดำปลายม้วน) ฝัง UV Texture Atlas `1024×1024` ([`texture.jpg`](./texture.jpg))
- **ขนาดจริงที่ส่งออก (W × H × D):** `0.141m × 0.376m × 0.514m` (`Scale = 1, 1, 1`)
- **สเปกไฟล์ & โครงสร้าง:** `6,144 tris` / `13 meshes` / `205.6 KB`
- **ตำแหน่ง Origin / Pivot:** กึ่งกลางฐานล่างระหว่างอุ้งเท้าทั้ง 4 ข้าง `(0, 0, 0)` (อุ้งเท้าทั้ง 4 วางแนบพื้น `Y = 0`), ด้านหน้าหัน `+Z`
- **โครงสร้างชิ้นส่วนย่อย (Rig-Ready Sub-mesh Hierarchy):**
  - `body` — ลำตัวและช่วงคอ
  - `head` *(Pivot ที่ข้อต่อคอ `[0, 0.226, 0.134]`)* — ศีรษะและแก้ม พร้อมลูก `ear_left`, `ear_right`, `eye_left`, `eye_right`, `nose`, `whiskers`
  - `tail` *(Pivot ที่โคนหาง `[0, 0.194, -0.144]`)* — หางโค้งม้วนปลาย
  - `leg_front_left`, `leg_front_right` *(Pivot ที่ข้อต่อหัวไหล่)* — ขาหน้าและอุ้งเท้า
  - `leg_back_left`, `leg_back_right` *(Pivot ที่ข้อต่อสะโพก)* — ขาหลังพร้อมข้อเท้าแมวและอุ้งเท้า
- **ไฟล์ภาพ Ref แนบ:**
  - Mode A (ภาพเดี่ยวเฉียง 3/4): [`ref_3q.png`](./ref_3q.png)
  - Mode B (แผ่น Turnaround 4 มุม): [`ref_turnaround.png`](./ref_turnaround.png)
- **สคริปต์สร้าง `.glb`:** [`generate_glb.mjs`](./generate_glb.mjs) → ส่งออก [`tuxedo_cat.glb`](./tuxedo_cat.glb)

## การนำไปใช้ในเกม (via `models.json`)
```json
{
  "id": "tuxedo_cat",
  "source": "assets/characters/tuxedo_cat/tuxedo_cat.glb",
  "target": "assets/models/characters/tuxedo_cat.glb"
}
```
