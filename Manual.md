# 📘 Manual.md — คู่มือการสร้างและนำเข้าโมเดล 3D (`.glb`) สำหรับโปรเจกต์ LEMON (Babylon.js มือถือ)

คู่มือนี้ออกแบบมาให้เป็น **Standard Operating Procedure (SOP)** แบบครบจบตั้งแต่เริ่มคิดไอเดีย → เตรียมภาพ Ref → สร้างไฟล์ `.glb` → ลดขนาด → ตรวจสอบ → เก็บในคลังกลาง **`Chayyyy05-cmd/models`** → และดึงไปใช้งานในเกม [`Chayyyy05-cmd/LEMON`](https://github.com/Chayyyy05-cmd/LEMON)

> ดูชุดพร้อมต์สำหรับแปลงรูปให้เป็นภาพ Reference ได้ใน [`Prompt.md`](./Prompt.md)

---

## 1. ภาพรวมสายการผลิตโมเดล 1 ชิ้น (End-to-End Pipeline)

```text
[1. เขียนบรีฟ] ─▶ [2. ทำภาพ Ref] ─▶ [3. สร้าง .glb] ─▶ [4. ลดขนาด & QA] ─▶ [5. เก็บใน models & ซิงก์เข้า LEMON]
  (Section 4)      (Prompt.md)      (AI/ปั้นมือ/โค้ด)   (gltf.report+Sandbox)   (catalog.json -> models.json)
```

---

## 2. องค์ประกอบภายในโมเดล 3D หนึ่งชิ้น (`.glb`)

ไฟล์ `.glb` (glTF Binary) เก็บข้อมูลทั้งหมดรวมไว้ในไฟล์เดียว โดย 1 ชิ้นงานประกอบด้วย:

1. **Mesh / Geometry (โครงสร้างสามเหลี่ยม):** รูปทรง 3 มิติของโมเดล ยิ่งมีหน้าสามเหลี่ยม (Triangles) เยอะ มือถือยิ่งทำงานหนัก
2. **UV Mapping:** แผนที่คลี่พื้นผิวสำหรับแปะภาพลวดลาย (เช่น หน้าจอเครื่อง POS, ลายไม้, ฉลากกล่อง)
3. **Material & PBR Textures:** ตัวกำหนดความสมจริงของวัสดุ ประกอบด้วยช่องหลัก:
   - **Base Color (Albedo):** สีหรือภาพพื้นผิวหลัก
   - **Roughness:** ความด้าน-ความเงา (`0` = เงาเหมือนกระจก, `1` = ด้านเหมือนกระดาษลัง)
   - **Metallic:** ความเป็นโลหะ (`0` = ไม้/พลาสติก/ผ้า, `1` = สเตนเลส/ทองเหลือง)
   - **Emissive:** ส่วนที่เรืองแสงเองได้ (เช่น ไฟ LED สถานะ, หน้าจอแท็บเล็ต — ทำงานร่วมกับ `GlowLayer` ใน Babylon.js ได้สวยมาก)
   - **Normal Map *(ทางเลือก)*:** ลวดลายนูนต่ำหลอกแสงโดยไม่ต้องเพิ่มโพลิกอน
4. **Scale, Pivot & Orientation (ขนาด จุดหมุน และทิศทาง):**
   - **1 unit = 1 เมตร** เสมอ
   - **Origin / Pivot** คือจุดอ้างอิง `(0, 0, 0)` เวลาเอาไปวางในฉากหรือใส่มือตัวละคร
5. **ชิ้นส่วนขยับได้ / แอนิเมชัน *(ถ้ามี)*:**
   - **ของแข็งขยับเป็นส่วน ๆ (Rigid Parts):** เช่น ประตูเตาอบ ก้านชงกาแฟ — ต้องแยกเป็น Sub-mesh และตั้งชื่อให้ชัดเจน
   - **ตัวละคร (Character):** ต้องมีกระดูก (**Skeleton / Rig**) และคลิปแอนิเมชัน (เช่น `Idle`, `Walk`)

---

## 3. ตารางสเปกมาตรฐานสำหรับเกมมือถือ Babylon.js (LEMON Mobile Spec)

อ้างอิงตามสเปกจริงของเกม **Sunrise Cafe Simulator 3D** ใน [`LEMON/TEST/Babylonjs`](https://github.com/Chayyyy05-cmd/LEMON/tree/main/TEST/Babylonjs):

| ประเภทโมเดล | จำนวน Triangles แนะนำ | ขนาด Texture สูงสุด | ขนาดไฟล์ `.glb` เป้าหมาย | จุดหมุน (Origin / Pivot) |
|---|---|---|---|---|
| **ของชิ้นเล็ก / ถือในมือ** *(แก้ว, ครัวซองต์, โดนัท, กล่อง)* | `100 – 1,500 tris` | `256×256` หรือ `512×512` | `20 – 200 KB` | กึ่งกลางฐานล่าง `Y = 0` *(หรือจุดที่มือจับ)* |
| **เครื่องจักร / เฟอร์นิเจอร์** *(เครื่องชง, เตาอบ, เคาน์เตอร์, โต๊ะ)* | `1,500 – 6,000 tris` | `512×512` ถึง `1024×1024` | `150 – 800 KB` | กึ่งกลางฐานล่างสุด `Y = 0` |
| **ตัวละคร (Character)** *(ลูกค้า, พนักงาน)* | `3,000 – 10,000 tris` | `512×512` ถึง `1024×1024` | `300 KB – 1.5 MB` | ระหว่างฝ่าเท้าทั้งสองข้าง `Y = 0` |
| **รวมทั้งฉากที่มองเห็นพร้อมกัน** | **ไม่เกิน `80,000 – 120,000 tris`** | WebP / Compressed | โหลดรวม `< 5–10 MB` | ใช้ **Mesh Instancing** สำหรับของซ้ำ |

### กฎสเกล & แกนพิกัด (ห้ามลืมก่อน Export!)
- **ขนาดเทียบจริงในเกม `LEMON`:**
  - ความสูงห้อง = `3.6 m`, ความสูงสายตาผู้เล่น = `1.62 m`
  - ความสูงเคาน์เตอร์หน้า = `0.98 m`, หลังเคาน์เตอร์ = `0.95 m`
  - แก้วกาแฟสูง ~`0.12 m`, กล่องวัตถุดิบ `0.42 × 0.30 × 0.36 m`, ลูกค้าสูง ~`1.68 m`
- **Scale = `(1, 1, 1)`** (Apply Transform ทุกครั้งก่อน Export เพื่อไม่ให้ขนาดเพี้ยนใน Babylon)
- **ทิศด้านหน้า:** หันด้านหน้าของทุกโมเดลไปทางแกนเดียวกัน (ใน glTF มาตรฐานคือ `+Z` หน้า, `+Y` บน)

---

## 4. แบบฟอร์มบรีฟโมเดล (Model Brief Template)

ก๊อปปี้แบบฟอร์มนี้ไปกรอกทุกครั้งก่อนเริ่มปั้นหรือสั่งสร้างโมเดล:

```markdown
- ชื่อโมเดล / ชื่อไฟล์: (เช่น espresso_machine_pro.glb)
- หมวดหมู่ & บทบาทในเกม: [ ] ตั้งประดับเฉย ๆ  [ ] โต้ตอบ/ชงได้  [ ] หยิบถือได้  [ ] ตัวละคร
- สไตล์ & วัสดุหลัก: (เช่น Stylized Low-Poly โทนดำด้าน + สเตนเลส + ทองเหลือง + ไฟ LED เขียว)
- ขนาดจริง (กว้าง x ลึก x สูง): (เช่น 0.76m x 0.48m x 0.60m)
- ตำแหน่ง Origin / Pivot: (เช่น กึ่งกลางฐานล่าง Y = 0)
- ชิ้นส่วนขยับได้ / สถานะที่ต้องแยก Sub-mesh: (เช่น portafilter_left, led_status, pour_point)
- ไฟล์ภาพ Ref แนบ: (ใช้ภาพที่ผ่านเช็กลิสต์จาก Prompt.md แล้ว)
```

---

## 5. วิธีสร้างไฟล์ `.glb` ทั้ง 3 สายหลัก

### สาย A — ใช้ AI Image-to-3D *(ไวที่สุด เหมาะกับของทรงซับซ้อน)*
1. ใช้ภาพ Ref **Mode A (ภาพเดี่ยวสะอาด)** จาก [`Prompt.md`](./Prompt.md)
2. อัปโหลดเข้า **Meshy.ai**, **Tripo3D** หรือ **Hyper3D Rodin**
3. ตั้งค่าก่อนเจน/Export:
   - เปิดโหมด **Low-Poly / Game Ready** หรือกำหนดเป้าหมาย `3,000–6,000 faces` (ไม่ใช่ High-Poly สำหรับงานพิมพ์)
   - ดาวน์โหลดไฟล์เป็น **`.glb`**
4. **ขั้นตอนบังคับ — ลดขนาดไฟล์ที่ [`gltf.report`](https://gltf.report/):**
   - ลากไฟล์ `.glb` ที่ได้จาก AI (ซึ่งมักใหญ่ 5–20 MB) เข้าเว็บ `gltf.report`
   - กดใช้สคริปต์/คำสั่ง Optimization พื้นฐาน:
     - **Resize Textures** ลงเหลือ `512×512` (ของเล็ก) หรือ `1024×1024` (ของใหญ่/ตัวละคร)
     - แปลงรูปเป็น **WebP** และเปิด **Meshopt / Draco Compression**
     - กด Export `.glb` ใหม่ — ขนาดไฟล์มักลดลงเหลือ `150–700 KB` ทันที!

---

### สาย B — ปั้นเองบนเว็บหรือคอม *(เบาและคุมโพลิกอนเป๊ะ 100%)*

#### 1) Blockbench (`web.blockbench.net` — ฟรีบนเบราว์เซอร์/แท็บเล็ต)
เหมาะมากสำหรับพร็อปและตัวละครสไตล์ Low-Poly / Cozy:
1. เลือกโปรเจกต์แบบ **Generic Model**
2. ปรับ Grid ให้ 1 บล็อก = `1 เมตร` หรือใช้สัดส่วนเทียบเคียง (เช่น `16 units = 1 เมตร` แล้วค่อยปรับ Export Scale)
3. ระบายสี Texture หรือ UV Paint โดยตรงบนโมเดล
4. Export: **`File → Export → Export glTF Model (.glb)`**

#### 2) Blender (`blender.org` — ฟรี มาตรฐานสาย 3D)
1. ตั้งหน่วยฉาก `Scene Properties → Units → Metric (1.0)`
2. ปั้นโมเดลให้เสร็จและจัด Material ด้วย **Principled BSDF** เท่านั้น (เพื่อให้ Export เป็น PBR ใน `.glb` ได้ครบทั้ง Base Color / Roughness / Metallic / Emission)
3. **ถ้าโพลิกอนเกินงบ:** ใส่ `Decimate Modifier` เพื่อลดจำนวนสามเหลี่ยมให้อยู่ในตารางสเปกข้อ 3
4. **จัดระเบียบก่อน Export (สำคัญมาก):**
   - วางฐานวัตถุแตะระนาบ `Z = 0` และอยู่ตรงจุด Origin `(0, 0, 0)`
   - กด `Ctrl + A → All Transforms` ให้ Scale เป็น `(1, 1, 1)` และ Rotation เป็น `(0, 0, 0)`
   - ตั้งชื่อ Sub-mesh ให้สื่อความหมาย (เช่น `oven_door`, `oven_body`)
5. Export: **`File → Export → glTF 2.0 (.glb/.gltf)`**:
   - Format: **`glTF Binary (.glb)`**
   - Include: ติ๊ก `Selected Objects` (ถ้าส่งออกเฉพาะชิ้นนั้น)
   - Transform: ติ๊ก **`+Y Up`**
   - Mesh: ติ๊ก **`Apply Modifiers`**, `UVs`, `Normals`
   - Material: เลือก Export, Image Format: **WebP** (ลดขนาดไฟล์)

---

### สาย C — สั่งสร้างผ่านแชทนี้ *(Procedural `.glb` สำหรับพร็อป/เฟอร์นิเจอร์)*
เหมาะกับเฟอร์นิเจอร์ เคาน์เตอร์ เครื่องจักร อาหาร Low-Poly ที่อยากคุมขนาด/Sub-mesh ตรงตามโค้ดเกมทันที:
1. กรอก **แบบฟอร์มบรีฟ (ข้อ 4)** พร้อมแนบภาพ Ref (ถ้ามี)
2. ระบุว่าจะให้เอาไปวางแทนชิ้นส่วนไหนใน [`LEMON/TEST/Babylonjs`](https://github.com/Chayyyy05-cmd/LEMON/tree/main/TEST/Babylonjs)
3. ระบบสามารถสร้างไฟล์ `.glb` เก็บใน repo `models` + อัปเดต `catalog.json` + เชื่อม `models.json` ในเกมให้ทันที

---

## 6. การตรวจสอบไฟล์ก่อนนำลงเกม (Pre-Flight QA)

เปิดเว็บฟรี **[Babylon.js Sandbox](https://sandbox.babylonjs.com/)** (หรือดูในหน้า **3D Model Gallery** ของ repo นี้ที่ `https://chayyyy05-cmd.github.io/models/`) แล้วตรวจ 6 ข้อนี้ทุกครั้ง:

| ลำดับ | สิ่งที่ต้องตรวจ | วิธีเช็กใน Babylon.js Sandbox |
|---|---|---|
| 1 | **สัดส่วน & จุด Origin** | เปิด `Inspector → Debug → Axes / Grid` ดูว่าฐานวางตรง `(0,0,0)` และสูงเท่าสเกลจริงไหม |
| 2 | **หน้า Mesh ไม่กลับด้าน** | หมุนดูครบ 360° ต้องไม่มีด้านไหนโปร่งใสหายไป (Flipped Normals) |
| 3 | **แสง PBR & โลหะ** | โลหะ/แก้วต้องสะท้อนแสงสวย ไม่ดำทึบ (ไฟล์ glTF ต้องมี IBL Environment Light) |
| 4 | **งบ Triangles & Draw Calls** | เปิด `Inspector → Statistics` เช็ก `Active Faces` และ `Draw Calls` ให้อยู่ในเกณฑ์ข้อ 3 |
| 5 | **ชื่อ Sub-mesh & Animation** | เปิด `Scene Explorer` เช็กชื่อชิ้นส่วน/ชื่อ Animation Group ว่าตรงกับที่โค้ดเรียกใช้ |
| 6 | **ขนาดไฟล์** | เช็กขนาดไฟล์ `.glb` บนดิสก์ไม่ควรเกิน `1–2 MB` ต่อชิ้น (สำหรับเกมมือถือ) |

---

## 7. โครงสร้างคลังโมเดล (`Chayyyy05-cmd/models`) & การดึงไปใช้ใน `LEMON`

### โครงสร้างโฟลเดอร์ใน repo `models`
- ใช้ตัวพิมพ์เล็กทั้งหมด คั่นด้วย `_` (`lowercase_snake_case`) ห้ามเว้นวรรค ห้ามภาษาไทย:
```text
models/
├── Manual.md                         ← คู่มือเล่มนี้
├── Prompt.md                         ← ชุดพร้อมต์เตรียมภาพ Ref
├── catalog.json                      ← สารบัญโมเดลทั้งหมด (หน้า Gallery อ่านจากไฟล์นี้)
└── assets/
    ├── machines/
    │   └── espresso_machine_pro/
    │       ├── espresso_machine_pro.glb
    │       ├── brief.md
    │       ├── ref_3q.png
    │       ├── ref_turnaround.png
    │       └── generate_glb.mjs
    ├── props/
    ├── furniture/
    └── characters/
```

### วิธีดึงและคัดลอกโมเดลจาก `models` มาเก็บไว้ในเกม `LEMON` (`models.json` Sync)
ในโปรเจกต์เกม (`LEMON/TEST/Babylonjs/`) จะมีไฟล์ **`models.json`** เป็นตัวบอกว่าเกมนี้ต้องการดึงโมเดลไหนจาก repo `models` มาคัดลอกเก็บไว้ในโฟลเดอร์ของตัวเองบ้าง:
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
1. เมื่อรัน `npm run sync-models`, `npm run build` หรือรัน GitHub Actions (`Sync 3D Models into LEMON`) สคริปต์ `sync-models.mjs` จะดึงไฟล์ `.glb` จาก `Chayyyy05-cmd/models@main` มา**คัดลอกเก็บไว้ใน `LEMON/TEST/Babylonjs/assets/models/` ของ Repo เกมโดยตรง** (และ `build.mjs` จะคัดลอกต่อไปยัง `dist/assets/` เพื่อ Build เกมให้อัตโนมัติ)
2. ในโค้ด Babylon.js 9:
   - ติดตั้ง `@babylonjs/loaders` และ import `@babylonjs/loaders/glTF` ใน [`main.js`](https://github.com/Chayyyy05-cmd/LEMON/blob/main/TEST/Babylonjs/src/main.js)
   - ใช้ `ImportMeshAsync` (ของชิ้นเดียว) หรือ `LoadAssetContainerAsync` + `instantiateModelsToScene()` (ของซ้ำหลายชิ้น)
   - เรียก `tagInteractable(rootNode, '<id>')` เพื่อใช้ Raycast + `HighlightLayer` ขอบเรืองแสง
   - ใช้กล่องล่องหน (`isVisible = false, checkCollisions = true`) แทนการเช็กชน Polygon ละเอียด และเปิด Environment Light (`RawCubeTexture` / IBL) ให้วัสดุ PBR สว่างสวย

---

## 🚀 เช็กลิสต์สรุปก่อน Push โมเดลใหม่ขึ้น `models`

- [ ] ไฟล์เป็น `.glb` ชื่อภาษาอังกฤษตัวพิมพ์เล็ก (`snake_case`) ใน `assets/<category>/<model_id>/`
- [ ] ทดสอบผ่าน **Babylon.js Sandbox** แล้ว (ไม่กลับด้าน, Origin อยู่ที่ฐาน, สเกล 1 unit = 1 m)
- [ ] ย่อขนาดด้วย **gltf.report** แล้ว (`< 1 MB` สำหรับของทั่วไป, Texture `<= 1024px`)
- [ ] เพิ่มรายการใน [`catalog.json`](./catalog.json) เพื่อให้ขึ้นบนหน้า **3D Model Gallery** อัตโนมัติ
- [ ] หากจะใช้ใน `LEMON` ให้เพิ่ม entry ใน `LEMON/TEST/Babylonjs/models.json` แล้วสั่ง Build / Deploy ได้เลย

