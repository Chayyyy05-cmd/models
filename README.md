# `Chayyyy05-cmd/models` — Central 3D Model Repository

คลังกลางสำหรับจัดเก็บ **คู่มือสร้างโมเดล 3D**, **Prompt สำหรับสร้างภาพ Reference**, **ภาพ Ref 3/4 & Turnaround**, **สคริปต์สร้างโมเดล** และ **ไฟล์ `.glb` จริง** พร้อมหน้า **3D Model Gallery** สำหรับพรีวิวโมเดลออนไลน์

## 3D Model Gallery (พรีวิวบนมือถือและคอมพิวเตอร์)
- **เปิดดู Gallery & หมุนชมโมเดล 3D ออนไลน์:** https://chayyyy05-cmd.github.io/models/

## เอกสารหลัก (Root Documentation)
- [`Manual.md`](./Manual.md) — คู่มือสิ่งที่ต้องใช้ในการสร้างโมเดล `.glb`, มาตรฐานสเกล/Origin, งบโพลิกอน และโครงสร้างโฟลเดอร์ของคลัง
- [`Prompt.md`](./Prompt.md) — ชุด Prompt จบสำหรับแปลงรูปต้นแบบให้เป็นภาพ Reference (ตัวละคร & สิ่งของ ทั้ง Mode A ภาพเดี่ยว 3/4 และ Mode B แผ่น Turnaround 4 มุม)
- [`catalog.json`](./catalog.json) — ดัชนีกลางของโมเดลทั้งหมดในคลัง (ใช้โดยหน้า 3D Model Gallery)

## โครงสร้างโฟลเดอร์ (Repository Structure)
```text
models/
├── Manual.md                         # คู่มือสร้างโมเดล 3D & มาตรฐานการจัดเก็บในคลัง
├── Prompt.md                         # Prompt แปลงรูป Ref (ตัวละคร & สิ่งของ)
├── catalog.json                      # ดัชนีกลางของโมเดลทั้งหมด
├── viewer/                           # เว็บ 3D Model Gallery (Babylon.js)
└── assets/
    ├── machines/                     # เครื่องมือ / เครื่องจักร
    │   └── espresso_machine_pro/
    │       ├── espresso_machine_pro.glb
    │       ├── brief.md
    │       ├── ref_3q.png
    │       ├── ref_turnaround.png
    │       └── generate_glb.mjs
    ├── props/                        # ของตกแต่ง / วัตถุดิบ / ภาชนะ
    ├── furniture/                    # เฟอร์นิเจอร์ / เคาน์เตอร์ / โต๊ะเก้าอี้
    └── characters/                   # ตัวละคร / NPC
```

## รายการโมเดลในคลัง (Model Inventory)

| Model ID | ชื่อโมเดล | หมวดหมู่ | โพลิกอน / Mesh | ขนาดไฟล์ | ขนาดจริง (W×H×D) | ไฟล์ `.glb` |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `espresso_machine_pro` | Pro Dual-Group Espresso Machine | `machines` | 3,884 tris / 92 meshes | 213.0 KB | 0.74 × 0.69 × 0.58 m | [`.glb`](./assets/machines/espresso_machine_pro/espresso_machine_pro.glb) · [`brief`](./assets/machines/espresso_machine_pro/brief.md) |
| `pocky_rose_box` | Pocky Rose Flavour Box | `props` | 104 tris / 2 meshes | 144.8 KB | 0.090 × 0.162 × 0.026 m | [`.glb`](./assets/props/pocky_rose_box/pocky_rose_box.glb) · [`brief`](./assets/props/pocky_rose_box/brief.md) |
| `pocky_festive_box` | Pocky Festive Delight Box | `props` | 104 tris / 2 meshes | 155.4 KB | 0.090 × 0.162 × 0.026 m | [`.glb`](./assets/props/pocky_festive_box/pocky_festive_box.glb) · [`brief`](./assets/props/pocky_festive_box/brief.md) |
| `tuxedo_cat` | Cozy Tuxedo Cat (Standing) | `characters` | 6,144 tris / 13 meshes | 205.6 KB | 0.141 × 0.376 × 0.514 m | [`.glb`](./assets/characters/tuxedo_cat/tuxedo_cat.glb) · [`brief`](./assets/characters/tuxedo_cat/brief.md) |

## การ Build Gallery ในเครื่อง (Local Preview)
```bash
npm install
npm run build
```