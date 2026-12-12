# `Chayyyy05-cmd/models` — Central 3D Model Repository

คลังกลางสำหรับจัดเก็บ **คู่มือสร้างโมเดล 3D**, **Prompt สำหรับสร้างภาพ Reference**, **ภาพ Ref 3/4 & Turnaround**, **สคริปต์สร้างโมเดล** และ **ไฟล์ `.glb` จริง** เพื่อนำไปใช้ซ้ำข้ามโปรเจกต์เกม (เช่น [`Chayyyy05-cmd/LEMON`](https://github.com/Chayyyy05-cmd/LEMON))

## 3D Model Gallery (พรีวิวบนมือถือและคอมพิวเตอร์)
- **เปิดดู Gallery & หมุนชมโมเดล 3D ออนไลน์:** https://chayyyy05-cmd.github.io/models/

## เอกสารหลัก (Root Documentation)
- [`Manual.md`](./Manual.md) — คู่มือสิ่งที่ต้องใช้ในการสร้างโมเดล `.glb`, มาตรฐานสเกล/Origin, งบโพลิกอน, โครงสร้างโฟลเดอร์ และวิธีดึงโมเดลไปใช้ในเกมด้วย `models.json`
- [`Prompt.md`](./Prompt.md) — ชุด Prompt จบสำหรับแปลงรูปต้นแบบให้เป็นภาพ Reference (ตัวละคร & สิ่งของ ทั้ง Mode A ภาพเดี่ยว 3/4 และ Mode B แผ่น Turnaround 4 มุม)
- [`catalog.json`](./catalog.json) — ดัชนีกลางของโมเดลทั้งหมดในคลัง (ใช้โดย 3D Model Gallery และสคริปต์ซิงก์)

## โครงสร้างโฟลเดอร์ (Repository Structure)
```text
models/
├── Manual.md                         # คู่มือสร้างโมเดล & สัญญาการใช้งานข้าม Repo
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

## วิธีดึงโมเดลมาเก็บและใช้ในโปรเจกต์เกม (Sync & Copy via `models.json`)
โปรเจกต์เกม (เช่น [`LEMON/TEST/Babylonjs`](https://github.com/Chayyyy05-cmd/LEMON/tree/main/TEST/Babylonjs)) เพียงประกาศไฟล์ `models.json` แล้วรัน `npm run sync-models`, `npm run build` หรือกดรัน GitHub Actions (`Sync 3D Models into LEMON`) ระบบจะดึง `.glb` จาก `Chayyyy05-cmd/models@main` มา**คัดลอกเก็บไว้ในโฟลเดอร์ `assets/models/` ของ Repo เกมโดยตรง** (มีสำเนาติด Repo ตัวเองและอัปเดตตามคลังกลางได้ตลอด):

```json
{
  "repository": "Chayyyy05-cmd/models",
  "ref": "main",
  "assets": [
    {
      "id": "espresso_machine_pro",
      "source": "assets/machines/espresso_machine_pro/espresso_machine_pro.glb",
      "target": "assets/models/machines/espresso_machine_pro.glb"
    }
  ]
}
```
> หรือกดปุ่ม **Copy `models.json`** ในหน้า [3D Model Gallery](https://chayyyy05-cmd.github.io/models/) เพื่อคัดลอก JSON ของโมเดลที่ต้องการไปวางได้ทันที

## การ Build Gallery ในเครื่อง (Local Preview)
```bash
npm install
npm run build
```