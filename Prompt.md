# 🎨 Prompt.md — ชุดพร้อมต์แปลงรูปต้นฉบับให้เป็นภาพ Reference สำหรับสร้างโมเดล 3D

เอกสารนี้รวม **พร้อมต์จบ (Image-to-Image Prompts)** สำหรับเปลี่ยนภาพถ่าย ภาพสเก็ตช์ หรือภาพจากเว็บที่ฉากหลังรก มุมเอียง หรือโดนบัง ให้กลายเป็น **ภาพ Reference มาตรฐานพร้อมปั้น/เจนโมเดล 3D (`.glb`)** สำหรับโปรเจกต์ **LEMON / Babylon.js**

> **สไตล์ค่าเริ่มต้น (Default):** `Stylized Low-Poly Cozy Mobile Game Art` — รูปทรงชัด สีสะอาด แยกชิ้นส่วนวัสดุง่าย และเบาเหมาะกับเกมมือถือ *(สามารถสลับสไตล์ได้ในหมวดที่ 4)*

---

## ⚡ วิธีใช้งาน (Quick Guide — 3 ขั้นตอน)

1. **แนบรูปต้นฉบับ** เข้าเครื่องมือ Image-to-Image AI (เช่น Gemini, ChatGPT Image, Flux Kontext หรือ Midjourney)
2. **เลือกโหมดให้ตรงกับเครื่องมือ 3D ปลายทาง:**
   - **Mode A (ภาพเดี่ยวสะอาด):** เหมาะที่สุดสำหรับโยนเข้า **AI Image-to-3D** (Meshy, Tripo3D, Rodin)
   - **Mode B (แผ่น Turnaround หลายมุม):** เหมาะสำหรับ **ปั้นเองใน Blender / Blockbench**, สั่งปั้นด้วยโค้ด หรือ **Multi-View AI**
3. **กด Copy พร้อมต์ด้านล่าง** (ถ้าอยากเปลี่ยนสไตล์ ให้เอาข้อความในหมวดที่ 4 มาแทนที่ช่วง `[STYLE]` ในวงเล็บ)

---

## 1. พร้อมต์จบแบบรวมในก้อนเดียว (All-in-One Universal Ref Prompt)

ใช้ก้อนนี้เมื่ออยากจบในพร้อมต์เดียว แค่แก้ `[SUBJECT_TYPE]` เป็น `full-body character` หรือ `isolated 3D prop/object` และแก้ `[STYLE]` (ค่าเริ่มต้นตั้งไว้เป็น Stylized Low-Poly ให้แล้ว):

```text
Transform the subject from the attached reference image into a clean, production-ready 3D modeling reference sheet.

- Subject type: [SUBJECT_TYPE: full-body character in neutral front-facing A-pose / isolated single object in clean 3/4 view]
- Art style: [STYLE: stylized low-poly cozy mobile game 3D asset, clean geometric silhouettes, simplified smooth PBR-friendly surfaces, crisp color blocking without micro-noise]
- Faithful adaptation: Strictly preserve the original design, silhouette, proportions, colors, clothing/material details, and key recognizable features from the source image. Reconstruct any occluded or cropped parts logically and cleanly.
- Composition & framing: Centered in frame with comfortable margins on all sides, completely uncropped, single subject only, remove all background clutter, extra people, hands holding the object, props, text, or logos unless part of the object itself.
- Background & lighting: Pure solid seamless #FFFFFF white background, soft even diffuse studio lighting, no harsh dark shadows, no dramatic rim glare, no reflections obscuring base colors, no floor horizon line.
- Quality rules: Sharp edges, symmetrical where appropriate, zero text labels, zero watermarks, zero grid lines.
```

---

## 2. พร้อมต์แปลงรูปเป็นภาพ Ref "ตัวละคร" (Character Reference)

### Mode A — ภาพเดี่ยวเต็มตัว A-Pose *(สำหรับ AI Image-to-3D: Meshy / Tripo3D / Rodin)*

คัดลอกพร้อมต์นี้เมื่อต้องการภาพเดี่ยวคลีน ๆ ให้ AI ถอดโครง 3D ทั้งตัวและแขนขาได้ไม่ติดกัน:

```text
Convert the character in the attached image into a single full-body 3D character reference render ready for automated image-to-3D reconstruction.

- Pose: Strictly standing upright facing directly forward in a neutral symmetrical A-pose, arms relaxed downward at a 35-degree angle away from the torso (no touching hips, no crossed arms), fingers slightly separated and relaxed, legs straight and feet hip-width apart pointing forward, head level looking straight ahead.
- Identity & details: Faithfully keep the exact face features, hairstyle, outfit design, accessories, and color palette from the attached image. Remove any held items, weapons, bags, or props that overlap the body.
- Art style: Stylized low-poly cozy 3D mobile game character style, clean simplified forms, distinct readable outfit layers, crisp non-muddy colors, smooth game-ready surface materials.
- Framing: Full body from top of hair to bottom of shoes, centered with generous white margin around the entire silhouette, zero cropping.
- Background & lighting: Pure flat #FFFFFF white background, bright even shadowless studio lighting so every crease and material color is clearly visible, no cast floor shadow, no text, no watermarks.
```

---

### Mode B — แผ่น Turnaround 3 มุม: หน้า / ข้าง / หลัง *(สำหรับ Blender / Blockbench / Multi-View AI)*

คัดลอกพร้อมต์นี้เมื่อต้องการสัดส่วนความสูง-ความหนาตรงกันเป๊ะทั้ง 3 ด้าน:

```text
Transform the character from the attached image into a clean 3-view orthographic character turnaround model sheet arranged horizontally left-to-right: Front View, Left Side Profile View, and Back View.

- Alignment & projection: Flat orthographic projection with zero perspective or wide-angle lens distortion. All three views must share the exact same scale, identical head-to-toe height, and align horizontally across eye level, shoulder line, waist, and shoe soles.
- Pose & consistency: Neutral symmetrical A-pose (arms angled 35 degrees away from torso, open relaxed hands, feet slightly apart) kept 100% identical across Front, Side, and Back views. Faithfully preserve the exact face, hairstyle, clothing details, and colors from the source image across every angle.
- Art style: Stylized low-poly cozy 3D mobile game character art, clean silhouettes, clear material separation, simplified game-ready details without messy micro-textures.
- Background & lighting: Pure solid #FFFFFF white background, uniform flat-to-soft studio lighting with minimal soft shading and zero dark shadows, no ground shadow, no text labels, no arrows, no grid lines, no watermarks.
```

---

## 3. พร้อมต์แปลงรูปเป็นภาพ Ref "สิ่งของ / พร็อป / เฟอร์นิเจอร์" (Object & Prop Reference)

### Mode A — ภาพเดี่ยวเฉียง 3/4 สะอาด *(สำหรับ AI Image-to-3D: Meshy / Tripo3D)*

คัดลอกพร้อมต์นี้เมื่อถ่ายรูปของจริง (เช่น เครื่องชงกาแฟ, เคาน์เตอร์, ขนม, แก้ว, เก้าอี้) แล้วอยากลบมือคน/โต๊ะรก ๆ ออกให้เหลือแต่วัตถุชิ้นเดียว:

```text
Extract and transform the main object from the attached image into a single isolated 3D game asset reference render.

- Angle & composition: Clean three-quarter (3/4) slightly elevated product view clearly revealing the front, one side, and top surface in one readable angle. Center the entire object inside the frame with comfortable white margins on all four sides and zero cropping.
- Cleanup & reconstruction: Completely remove all surrounding clutter, tables, walls, hands, people, cables, or overlapping objects from the source photo. Logically reconstruct any hidden or cropped corners so the object looks complete and structurally solid.
- Art style: Stylized low-poly cozy 3D mobile game prop style, crisp beveled edges, slightly chunky readable proportions, clean material contrast (matte wood, brushed metal, ceramic, clear glass), zero noisy photorealistic dirt unless essential.
- Faithfulness: Keep the exact shape language, key buttons/screens/handles, proportions, and color scheme of the source object.
- Background & lighting: Pure seamless #FFFFFF white studio background, soft even wraparound lighting, no heavy dark contact shadow, no reflections washing out details, no text, no price tags, no watermarks.
```

---

### Mode B — แผ่น Turnaround 4 มุม: หน้า / ข้าง / หลัง / บน *(สำหรับ Blender / Blockbench / ปั้นด้วยโค้ด)*

คัดลอกพร้อมต์นี้เมื่อต้องการสัดส่วน กว้าง × ลึก × สูง ตรงเป๊ะเพื่อปั้นขึ้นรูป:

```text
Convert the main object from the attached image into a clean 2x2 orthographic 4-view technical 3D model sheet showing: Front View (top-left), Side Profile View (top-right), Back View (bottom-left), and Top-Down View (bottom-right).

- Orthographic accuracy: Strictly flat orthographic camera with zero perspective foreshortening. All four views must match at the exact same physical scale, aligned proportions, and consistent structural features (buttons, handles, seams, legs).
- Cleanup: Isolate the object completely from any background, hands, or surrounding scene in the original photo, reconstructing hidden sides cleanly and symmetrically where appropriate.
- Art style: Stylized low-poly cozy 3D mobile game asset style, crisp clean geometry, clear solid color blocking and distinct material zones.
- Background & lighting: Pure solid #FFFFFF white background, soft even diffuse lighting with zero harsh shadows, no dimension lines, no text labels, no borders, no watermarks.
```

---

## 4. ตัวเลือกปรับสไตล์ `[STYLE]` (Swappable Style Presets)

หากต้องการเปลี่ยนสไตล์จากค่าเริ่มต้น ให้ก๊อปปี้ 1 ก้อนด้านล่างไปแทนที่บรรทัด `Art style:` ในพร้อมต์ข้างบนครับ:

- **ค่าเริ่มต้น — Stylized Low-Poly (แนะนำสำหรับเกมมือถือ LEMON / Babylon.js):**
```text
stylized low-poly cozy mobile game 3D asset, clean geometric silhouettes, subtle chunky proportions, simplified PBR-friendly surfaces, crisp color blocking without micro-noise
```

- **Semi-Realistic PBR (สมจริงปานกลาง เหมาะกับงานโชว์รายละเอียดวัสดุ):**
```text
clean semi-realistic 3D game asset, accurate real-world proportions, crisp PBR material separation (brushed steel, natural wood grain, ceramic, glass), neat wear-free studio finish
```

- **Cozy Cartoon / Chibi (น่ารักสดใส สัดส่วนหัวโต/มุมโค้งมน):**
```text
cute stylized cartoon chibi 3D game art, rounded friendly shapes, expressive simplified proportions, vibrant pastel-warm color palette, smooth matte-to-satin finish
```

- **Blocky / Voxel (เหลี่ยมสไตล์ Blockbench / Minecraft):**
```text
clean blocky low-poly cuboid 3D asset style inspired by Blockbench game models, crisp 90-degree edges, flat pixel-clean color panels, minimal vertex complexity
```

---

## 5. พร้อมต์ซ่อมภาพด่วน (Quick Fix Follow-Up Prompt)

หาก AI เจนภาพรอบแรกออกมาแล้วมีจุดเพี้ยน (เช่น แขนแนบลำตัวเกินไป, มีเงาเข้มบนพื้น, หรือมีมือคนติดมา) ให้พิมพ์ต่อในแชทเดิมด้วยข้อความนี้:

```text
Keep the exact same subject design and colors, but fix only these issues:
1. Make the background pure solid #FFFFFF white with zero floor shadows.
2. [For character: widen the arms clearly into a clean 35-degree A-pose with visible gaps between arms and torso / For object: remove all extra background props and reconstruct the cropped side cleanly].
3. Ensure the entire subject fits inside the frame with comfortable white margins and zero text or labels.
```

---

## ✅ เช็กลิสต์ตรวจภาพ Ref ก่อนส่งไปสร้าง `.glb`

| ข้อตรวจ | ผ่านเมื่อ... |
|---|---|
| **1. มุม & ท่าทาง** | ตัวละครยืนตรง A-pose แขนกางออกไม่ติดตัว / สิ่งของเห็นทรงครบ (3/4 หรือหน้า-ข้าง-หลัง) |
| **2. เฟรมภาพ** | เต็มชิ้น หัวไม่ขาด เท้าไม่ขาด ขอบวัตถุไม่โดนตัด |
| **3. ความสะอาด** | ไม่มีมือคน ไม่มีสิ่งของอื่นซ้อนทับ ไม่มีข้อความ/ลายน้ำ |
| **4. พื้นหลัง** | สีขาวล้วน (`#FFFFFF`) หรือสีเรียบสว่าง ไม่มีฉากรก |
| **5. แสงเงา** | สว่างทั่วถึง ไม่มืดจมเงา ไม่สะท้อนจ้าจนเพี้ยนสี |
| **6. สไตล์** | ตรงกับสไตล์ของเกมใน `LEMON` (เช่น Stylized Low-Poly) |
