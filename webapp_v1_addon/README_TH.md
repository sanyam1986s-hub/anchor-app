# ส่วนเสริม Anchor 3D สำหรับ WebApp_v1 (ดึงค่าออกแบบจาก ETABS)

เวอร์ชัน v2.0 — 14 ธ.ค. 2569

## วิธีที่ 1: วางไฟล์แอปเต็ม (เร็วสุด ใช้ได้ทันที)
1. ดาวน์โหลด `versions/Anchor_Support_Design_v2.0.html` จาก repo นี้ (หรือจาก Google Drive โฟลเดอร์ backup)
2. คัดลอกไปไว้ที่ `D:\Claude_Project\Claude_ดึงค่าออกแบบ จาก Etabs\WebApp_v1\Anchor_Design_3D.html`
3. เพิ่มปุ่มใน `index.html` ของ WebApp_v1:
   ```html
   <a href="Anchor_Design_3D.html" target="_blank" class="btn">⚓ ออกแบบ Anchor 3D (ACI 318-25)</a>
   ```
4. ใน ETABS: Display ▸ Show Tables ▸ Joint Output ▸ Reactions ▸ **Joint Reactions** → Copy →
   ในแอป แท็บ Anchor ▸ การ์ด “โหมดการออกแบบ Anchor” ▸ 📥 นำเข้าแรงจาก ETABS → วาง → เลือกหน่วย → นำเข้า

## วิธีที่ 2: ฝังเฉพาะภาพ 3D ลงในหน้าของ WebApp_v1
```html
<canvas id="anc3d" style="width:100%;height:460px"></canvas>
<script src="anchor3d.js"></script>
<script>
  const v = Anchor3D.create(document.getElementById('anc3d'));
  v.setScene({
    panel:{W:60, H:60, ha:40},                 // คอนกรีต cm
    plate:{B:30, N:30, t:2.5, cx:0, cy:0},      // แผ่นเหล็ก cm
    member:{type:'H', d:15, bf:15, tw:0.7, tf:1.0, len:30, axis:'x'},
    bolts:[{x:-10,y:-10,id:1},{x:10,y:-10,id:2},{x:10,y:10,id:3},{x:-10,y:10,id:4}],
    hef:15, da:2.0, atype:'Castin', color:'#1a7f37',
    forces:{N:5000, V:2000, dir:'right'}        // kg
  });
  // v.setView('iso'|'top'|'front'|'side'); v.toggle('cone'|'xray'|'dims'|'forces'); v.toDataURL()
</script>
```

ถ้าแนบ `index.html` ของ WebApp_v1 มา จะฝังโหมดนี้เข้าไปในแอปโดยตรงและส่งค่าจาก ETABS เข้าอัตโนมัติให้
