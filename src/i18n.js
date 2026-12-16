/* ==========================================================================
   I18N v1.0 (v2.4) — สลับภาษา ไทย 🇹🇭 / อังกฤษ 🇬🇧 + ป้ายสถานะภาษา
   หลักการ: แปลข้อความบนหน้าจอด้วยพจนานุกรมวลี (ยาวก่อนสั้น) — ไม่แตะค่าที่ป้อน/การคำนวณ
   - เก็บข้อความเดิมของแต่ละ text node → สลับกลับเป็นไทยได้ทันที
   - MutationObserver แปลส่วนที่โปรแกรมวาดใหม่ (ผลคำนวณ ผัง 2D การ์ด) อัตโนมัติ
   - ไม่แปลคู่มือ (#helpApp) และช่องป้อนค่า; ภาพ 3D (canvas) แปลผ่าน I18N.tr()
   ใช้ซ้ำ: I18N.set('en'|'th'), I18N.lang, I18N.tr(text), I18N.stats
   ========================================================================== */
(function(root){
'use strict';
const D={
/* ---- app / header / tabs ---- */
'โปรแกรมออกแบบ Anchor to Concrete (เวอร์ชันเว็บ)':'Anchor to Concrete Design (Web Version)',
'ฉบับสมบูรณ์':'Complete edition','ครบทุกโหมดการวิบัติ':'all failure modes','ผังตำแหน่งแบบพิกัด':'coordinate layout','เพิ่ม/ลบได้':'add/remove','คำนวณและอัปเดตผลแบบ':'live calculation','เรียลไทม์':'real time',
'จัดทำโดย':'Prepared by','นายสัญญา มูลอาสา':'Mr. Sanya Moonasa',
'บทที่ 17':'Chapter 17','Support เหล็ก + จุดต่อ':'Steel Support + Connections','คู่มือการใช้งาน':'User Manual','คู่มือ / เอกสารอ้างอิง':'Manual / References','คู่มือและเอกสารอ้างอิง':'Manual and references',
'ติดตั้งแอปนี้':'Install this app','ติดตั้งแอป':'Install app','พิมพ์ / บันทึก PDF':'Print / Save PDF','ส่ง LINE':'Share LINE','ส่งอีเมลสรุปผล':'Email summary',
'ป้อนข้อมูล':'Input','วัสดุ · ขนาด · ระยะ · แรง':'Materials · Sizes · Distances · Loads','วิเคราะห์ / ออกแบบ':'Analysis / Design','อัตโนมัติ · จัดเรียง · ตรวจระยะ · 2D/3D':'Auto · Layout · Distance check · 2D/3D',
'ผลลัพธ์ / รายงาน':'Results / Report','สรุปผล · รายการคำนวณ · พิมพ์':'Summary · Calculation sheet · Print',
'ลำดับขั้นตอน':'Step by step','อิสระ':'Free','อัตโนมัติ':'Auto','กดคำสั่ง':'Manual run','คำนวณ':'Calculate','ออกแบบอัตโนมัติ':'Auto design','พิมพ์':'Print','คู่มือ':'Manual','ค่าสรุป':'Summary','ธีม':'Theme',
'สถานะรวม Anchor':'Anchor overall status','Load Case ผ่าน':'Load Cases pass','DCR สูงสุด (วิกฤต)':'Max DCR (governing)','φNn แรงดึง':'φNn tension','φVn แรงเฉือน':'φVn shear','ปฏิสัมพันธ์ N+V':'N+V interaction',
'ตรวจระยะ/ผัง':'Distance/layout check','กดดูข้อเสนอแก้ไข + ปุ่มนำไปใช้':'Tap for fix suggestions + apply',
'ดูรายงานเต็ม':'Full report','ย่อรายงาน':'Collapse report','ซ่อนไว้ — กด':'hidden — tap','ย่อรายงาน: แสดงเฉพาะข้อที่ไม่ผ่าน':'Collapse: show failed items only','ดูรายงานผลตรวจเต็มทุกข้อ พร้อมสมการและอ้างอิง ACI':'Show the full check report with equations and ACI references','พร้อมทำงาน':'Ready','โหมดอัตโนมัติ':'auto mode','มุมมองอิสระ':'free view','คำนวณเสร็จ':'Calculated','ไม่ผ่าน':'NG','ผ่าน':'OK','ข้อ':'items','รายการ':'items',
'ขั้นตอนที่':'Step','ย้อนกลับ':'Back','ถัดไป':'Next',
/* ---- print ---- */
'เลือกส่วนที่ต้องการพิมพ์':'Select sections to print','ข้อมูลนำเข้า':'Inputs','ผังตำแหน่ง/รูปตัด':'Layout/section','ผลตรวจสอบ/DCR':'Check results/DCR','กราฟเปรียบเทียบกำลัง':'Strength comparison chart',
'รายการคำนวณโดยละเอียด':'Detailed calculation','สมการ+แทนค่า+รูป ทุก Load Case':'equations + substitution + figures, all Load Cases','สมการ + แทนค่า + ผล':'equations + substitution + result',
'📝 ข้อมูลออกแบบ':'📝 Design input','1. ระยะ · จุดยึด · น้ำหนัก':'1. Dimensions · supports · loads','1ก. Load Case · Combination · แรงบน Member':'1a. Load Case · Combination · member loads','2. วัสดุ · หน้าตัดเหล็ก':'2. Materials · steel sections','3. จุดต่อ · แผ่นยึด · รอยเชื่อม':'3. Connections · base plates · welds','▲ ซ่อน':'▲ Hide','▼ แสดง':'▼ Show','✅ ผลการตรวจสอบรวม · แรงปฏิกิริยา':'✅ Overall check result · support reactions','⚡ ย่อ — Ratio + รายการแก้ไข':'⚡ Brief — ratios + fixes','📑 ละเอียด — ผลตรวจรวม + แรงปฏิกิริยา':'📑 Detailed — summary + reactions','📑 ผลการออกแบบและรายการคำนวณ — สมการ + แทนค่า + ผล':'📑 Design results and calculation — equations + substitution + result','เกณฑ์ / ชุดแรงวิกฤต':'criterion / governing combo','✏️ แก้ไข':'✏️ Edit','⚙️ ปรับค่าอัตโนมัติให้ผ่าน':'⚙️ Auto-adjust to pass','✅ ผ่านทุกรายการ':'✅ All items OK','ยังไม่มีผลคำนวณ':'No results yet',
'พิมพ์เดี๋ยวนี้':'Print now','ข้อมูลโครงการและผู้ออกแบบ':'Project information','โครงการก่อสร้าง':'Project','ชื่อชิ้นส่วน/ตำแหน่งที่ออกแบบ':'Element / Location','เลขที่รายการคำนวณ':'Calc No.','ผู้ออกแบบ':'Designed by','ผู้ตรวจสอบ':'Checked by','วันที่':'Date',
'โครงการ':'Project','ชิ้นส่วน/ตำแหน่ง':'Element/location','ยังไม่ระบุ':'not set',
/* ---- anchor mode / layout ---- */
'โหมดการออกแบบ Anchor':'Anchor design mode','ป้อนค่าเองและตรวจสอบ':'Manual input & check','พร้อมภาพ 3D':'with 3D view','ออกแบบ Anchor อัตโนมัติ':'Automatic Anchor design','ดูภาพ 3D':'View 3D',
'ขอบคอนกรีตรายด้าน':'Concrete edges per side','ระยะจากศูนย์กลางแผ่นเหล็ก/เสา ถึงขอบคอนกรีต':'distance from plate/column center to concrete edge','เว้นว่าง = ไม่มีขอบใกล้':'blank = no near edge','จาก Anchor ริมสุด':'from the outermost Anchor',
'ขอบซ้าย':'Left edge','ขอบขวา':'Right edge','ขอบบน':'Top edge','ขอบล่าง':'Bottom edge',
'จัดเรียง Anchor และระยะต่าง ๆ':'Anchor layout and distances','โปรแกรมกำหนดให้':'set by program','ใช้ค่าที่คุณป้อน':'uses your value','แก้ช่องใดก็ล็อกช่องนั้นให้':'editing a field locks it',
'ขนาด Anchor':'Anchor size','ระยะฝัง':'Embedment','จำนวนแถวตาม X':'Rows along X','จำนวนแถวตาม Y':'Rows along Y','ระยะห่างตาม X':'Spacing along X','ระยะห่างตาม Y':'Spacing along Y',
'เยื้องกลุ่มจากศูนย์แผ่น X':'Group offset from plate center X','เยื้องกลุ่มจากศูนย์แผ่น Y':'Group offset from plate center Y','ระยะ Anchor ถึงขอบแผ่น':'Anchor to plate edge','ความหนาแผ่นเหล็ก':'Plate thickness',
'ปลดล็อกทั้งหมด':'Unlock all','ล็อกทั้งหมด':'Lock all','ใช้ผังกริดตามค่าด้านบน':'Use grid layout from values above','ปรับค่าที่ 🔓 ใหม่ทันทีเมื่อแก้ค่าใด ๆ':'Re-adjust 🔓 values on any edit',
'ปรับหาระยะอัตโนมัติให้ผ่านทุกข้อ':'Auto-adjust distances to pass all checks','ค่าที่ 🔓':'🔓 values','ให้โปรแกรมปรับหาค่าที่ 🔓 ใหม่ทั้งหมดจนผ่านทุกข้อ':'Let the program re-solve all 🔓 values until everything passes',
'ดูข้อเสนอแก้ไขด้านล่าง':'see fix suggestions below','นำไปใช้':'Apply','ระยะห่างน้อยสุด':'Minimum spacing','คอนกรีต':'Concrete',
'กำลัง ACI 17 ทุก Load Case':'ACI 17 strength, all Load Cases','กรณีวิกฤต':'governing case',
'ขนาดเล็กสุดที่พิจารณา':'Smallest size considered','ขนาดใหญ่สุดที่พิจารณา':'Largest size considered','ความละเอียด':'Step','จากตื้นไปลึก':'shallow to deep','ภายในขีดจำกัด':'within limits','จนผ่าน':'until OK','ทุก Load Case':'all Load Cases','แล้วเติมค่าลงช่องให้':'then fills the fields',
'ต่ำสุดที่ยอมรับ':'Minimum accepted','ตามเอกสารผลิตภัณฑ์/หน้างาน':'per product data/site','จำนวน Anchor ขั้นต่ำ':'Minimum number of Anchors','ผังที่โปรแกรมเลือก':'layout chosen by program','เริ่มออกแบบ':'Start design',
/* ---- materials ---- */
'วัสดุ':'Materials','มาตรฐาน':'Standard','การใช้งาน':'Use','เกรด':'Grade','เหล็กรูปพรรณและแผ่นเหล็ก':'Structural steel and plates','เหล็กรูปพรรณ H, I, C, L และแผ่นเหล็กทั่วไป':'H, I, C, L sections and general plates',
'กำลังสูง ไม่แนะนำงานเชื่อม':'high strength, not for welding','โครงสร้างทั่วไปกำลังสูงขึ้น':'general structural, higher strength','ไม่เน้นงานเชื่อม':'not for welding','โครงสร้างงานเชื่อม กำลังสูง':'welded structures, high strength','โครงสร้างงานเชื่อม':'welded structures',
'เหล็กรูปพรรณขึ้นรูปเย็น':'cold-formed sections','ท่อกลมโครงสร้าง':'structural round tube','ท่อเหลี่ยม/สี่เหลี่ยมผืนผ้า':'square/rectangular tube','เหล็กรูปพรรณ/แผ่น (นำเข้า)':'sections/plates (imported)','เหล็กเส้นกลม/เหล็กยึด':'round bars/anchor rods',
'แท่งเกลียว':'threaded rod','แรงยึดสูง':'high-strength','เกลียวตลอด':'fully threaded','เหล็กเส้นกลม':'round bar','เหล็กข้ออ้อย':'deformed bar','ลวดเชื่อม':'Electrode',
'ทรงกระบอก':'cylinder','ลูกบาศก์':'cube','โดยประมาณ':'approx.','ตามพื้นที่หน้าตัดระบุ':'per stated section area','ตามความหนา':'by thickness',
'ตารางวัสดุตามมาตรฐานที่ใช้ในประเทศไทย':'Material table — standards used in Thailand','คลิกเพื่อเปิด':'click to open',
/* ---- dual card / 3D ---- */
'ผังแปลน 2D / ภาพ 3D':'2D plan / 3D view','ผังแปลน 2D / รูปตัด / ภาพ 3D':'2D plan / sections / 3D view','รูปตัด X-X':'Section X-X','รูปตัด Y-Y':'Section Y-Y','แก้ไขตำแหน่ง Bolt':'Edit Bolt positions','รูปตัด X-X — ตัดตามแนวแกน X (ตรงกับเส้นตัด X-X ในผังแปลน)':'Section X-X — cut along the X axis (matches cut line X-X on the plan)','รูปตัด Y-Y — ตัดตามแนวแกน Y (ตรงกับเส้นตัด Y-Y ในผังแปลน)':'Section Y-Y — cut along the Y axis (matches cut line Y-Y on the plan)','แกน X-Y · ทิศแรง · ระยะขอบ ตรงกันทั้งสองภาพ':'X-Y axes · force directions · edge distances match in both views',
'ผังแปลน 2D':'2D plan','ภาพ 3D':'3D view','ซ่อน':'Hide','แสดง':'Show','ผังแปลน (Plan View)':'Plan view','พุ่งออกจากหน้าคอนกรีต':'out of the concrete face','ขึ้น':'up','ขวา':'right',
'ตรงผัง 2D':'Match 2D plan','ไอโซเมตริก':'Isometric','ด้านบน':'Top','ด้านหน้า':'Front','ด้านข้าง':'Side','หน้าคอนกรีต':'Concrete face','ตั้ง (ผนัง/เสา)':'Vertical (wall/column)','นอน (พื้น/ฐาน)':'Horizontal (slab/footing)','ตั้ง':'Vertical','นอน':'Horizontal',
'ลากหมุน':'drag to rotate','ล้อ/2 นิ้วซูม':'wheel/2-finger zoom','ดับเบิลคลิกรีเซ็ต':'double-click to reset','ลากเมาส์เพื่อหมุน':'drag to rotate','ล้อเมาส์ซูม':'wheel to zoom','ลากเพื่อเลื่อน':'drag to pan',
'คลิก=เลือก':'click=select','กดค้าง/คลิกขวาแล้วลาก=เลื่อน':'hold/right-drag=pan','แตะค้างแล้วลาก=เลื่อน':'hold & drag=pan','กดค้างแล้วลาก=เลื่อนรูป':'hold & drag=pan view','ดับเบิลคลิก=แก้ไข':'double-click=edit','แตะ=เลือก':'tap=select','แตะ 2 ครั้ง=แก้ไข':'double-tap=edit','ล้อซูม':'wheel zoom','2 นิ้วซูม':'2-finger zoom',
'เปิดหน้าแก้ไขเต็มจอ':'Open full-screen editor','หน้าแก้ไข Anchor เต็มจอ':'Anchor full-screen editor','หน้าแก้ไข Support เต็มจอ':'Support full-screen editor','ปรับแก้อัตโนมัติ':'Auto-adjust','ปิดและอัปเดต':'Close & update',
'ยังมีรายการไม่ผ่าน':'Some items still fail','ปรับอัตโนมัติแล้วปิด':'Auto-adjust & close','ปิดโดยไม่ปรับ':'Close without adjusting','กลับไปแก้':'Back to editing','รายการที่ไม่ผ่าน':'Failing items',
'Ratio สด ทุกรายการ':'Live ratio, all items','Ratio สด — กรณีวิกฤต':'Live ratio — governing case','Ratio สูงสุด':'Max ratio','ยังไม่ได้เลือกชิ้นส่วน — คลิกที่ผัง/ภาพ 3D':'No part selected — click the 2D plan / 3D view','เลือก: ':'Selected: ',
'คลิกชิ้นส่วนในผัง 2D / ภาพ 3D = เลือก (สีชมพู) · ดับเบิลคลิก = เปิดหน้าแก้ไขเต็มจอที่ชิ้นส่วนนั้น':'Click a part in the 2D plan / 3D view = select (pink) · double-click = open the full-screen editor at that part',
'คลิก Member / แผ่นยึด ในผัง 2D หรือภาพ 3D = เลือก (สีชมพู) · ดับเบิลคลิก = เปิดหน้าแก้ไขเต็มจอ':'Click a member / plate in the 2D plan or 3D view = select (pink) · double-click = open the full-screen editor',
'คอนกรีตรองรับ + ระยะขอบ':'Supporting concrete + edge distances','ชิ้นส่วนเหล็กที่ยึด':'Attached steel member','ผ่านทุก Load Case และระยะ/ผังทุกข้อ':'All load cases and layout checks pass',
'1 นิ้วหมุน':'1 finger rotate','2 นิ้วซูม/เลื่อน':'2 fingers zoom/pan','แตะ 2 ครั้งรีเซ็ต':'double-tap to reset',
'คอนกรีตโปร่งใส':'Transparent concrete','กรวยแตกหัก':'Breakout cone','บันทึกภาพ PNG':'Save PNG','มุมมอง':'View',
'แผ่นเหล็ก B ตามแกน X':'Plate B along X','แผ่นเหล็ก N ตามแกน Y':'Plate N along Y','ความหนาแผ่น':'Plate thickness','ว่าง = อัตโนมัติ':'blank = auto','แผ่นเหล็ก':'Steel plate','เอว (Web) ตามแกน':'Web along axis','ท่อกลม':'Round tube',
'กว้าง':'Width','ยาว':'Length','ไม่มีข้อมูลสำหรับแสดงภาพ 3D':'No data for the 3D view',
'ผังบน':'Plan','รูปตัด':'Section','แรง: กรณีวิกฤต':'Load: governing','แรง: ทั้งหมด (ทุกทิศ)':'Load: all (every direction)','แสดงค่าแรง':'Show force values','ป้ายกำกับ':'Labels','พิกัด':'Coordinates','แสดงเส้นบอกระยะ':'Show dimension lines',
'ศูนย์กลาง':'center','ตั้งฉากหน้า':'normal to face','ลงล่าง':'down','ขึ้นบน':'up','ซ้าย':'left','หลายทิศตาม Load Case':'several directions by Load Case',
'ผังตำแหน่ง Bolt / รูปตัด + พิกัด Anchor':'Bolt layout / section + Anchor coordinates','อัปเดตอัตโนมัติ':'auto update',
/* ---- inputs ---- */
'ชนิด Anchor และวัสดุ':'Anchor type and material','ชนิด Anchor':'Anchor type','กำหนดเลือกเอง':'Custom','กำลังจุดคราก':'yield strength','กำลังดึงประลัย':'ultimate tensile strength','แก้ไขได้':'editable',
'ผลิตภัณฑ์ Adhesive':'Adhesive product','กำหนดเอง':'Custom','ไม่แตกร้าว-แห้ง':'uncracked-dry','แตกร้าว':'cracked','ไม่แตกร้าว-เปียก':'uncracked-wet','กำลังอัดคอนกรีต':'concrete compressive strength','จากตาราง':'from table',
'ความลึกฝังยึด':'embedment depth','คอนกรีตแตกร้าว':'Cracked concrete','ไม่แตกร้าว รูแห้ง':'Uncracked, dry hole','ไม่แตกร้าว รูเปียก':'Uncracked, wet hole','สภาพคอนกรีต/รูเจาะ':'Concrete/hole condition','ใช้กับทุกชนิด Anchor':'applies to all Anchor types',
'เกรดเหล็ก Bolt':'Bolt steel grade','หรือป้อนค่าเอง':'or enter your own','พื้นที่แบริ่งหัว':'Head bearing area','เติมตามขนาด':'filled by size',
'แรงกระทำ':'Loads','กรณีโหลด':'load cases','สูงสุด':'max','กรณี':'cases','ชื่อ Load Case':'Load Case name','ทิศเฉือน':'Shear direction','เพิ่ม Load Case':'Add Load Case','รวม':'Total',
'นำเข้าแรงจาก ETABS':'Import forces from ETABS','หน่วยแรงในตาราง':'Force unit in table','เฉพาะ Joint/Label (ว่าง = ทั้งหมด)':'Only Joint/Label (blank = all)','นำเข้า':'Import','กรณีวิกฤต)':'governing cases)',
'พิกัดตำแหน่ง Anchor':'Anchor coordinates','ดอก':'pcs','คอนกรีตรองรับ — ความกว้าง (X)':'Supporting concrete — width (X)','คอนกรีตรองรับ — ความสูง (Y)':'Supporting concrete — height (Y)','หนาคอนกรีต':'concrete thickness',
'เพิ่ม Bolt':'Add Bolt','เว้นว่างแถวที่ไม่ใช้':'leave unused rows blank','พิกัดวัดจาก':'coordinates measured from','จุดศูนย์กลางแผ่น':'plate center','ใช้ค่าลบสำหรับซ้าย/ล่าง':'use negative values for left/bottom',
/* ---- results ---- */
'ผลการตรวจสอบขั้นสุดท้าย':'Final check result','ผลการตรวจสอบรวม':'Overall check result','ผล':'Result','ไม่ผ่าน (NG)':'NG','ไม่ผ่านเกณฑ์ (NG)':'Not OK (NG)','ผ่านเกณฑ์':'OK','ผ่านทุกรายการ':'All checks OK','อัตราส่วนสูงสุด':'max ratio',
'แสดงกำลังต้านทาน φRn ของ':'Showing design strength φRn of','โหมดที่ควบคุมมีป้าย GOVERN':'governing mode is tagged GOVERN','เปรียบเทียบกำลังต้านทานแต่ละโหมด':'Design strength by failure mode',
'ตรวจสอบปฏิสัมพันธ์แรงดึง–แรงเฉือนพร้อมกัน':'Combined tension–shear interaction check','ตรวจกรณีแรงดึงและแรงเฉือนกระทำ':'Check tension and shear acting','พร้อมกัน':'together','แสดงค่าแรงบนกราฟ':'Show values on chart',
'กรณีเกณฑ์':'Criterion','ผลรวม':'Sum','จุดในกราฟ = แต่ละ Load Case (เลขกำกับ)':'chart points = each Load Case (numbered)','จุดใหญ่=กรณีวิกฤต':'large dot = governing','พื้นที่เขียว=ช่วงยอมรับได้':'green area = acceptable','เขียว=ผ่าน':'green = OK','แดง=ไม่ผ่าน':'red = NG',
'เลือก Load Case ที่จะแสดงรายการคำนวณ':'Choose the Load Case to show','สมการ + แทนค่า + รูปพื้นที่':'equations + substitution + area figures','เลือก Load Case':'choose Load Case','วิกฤต':'governing','แสดงทั้งหมด':'show all',
'โหมดแรงดึง':'Tension modes','โหมดแรงเฉือน':'Shear modes','พื้นที่ฉายวิบัติ':'projected failure area','แผนผัง + รูปตัด':'plan + section','การคำนวณระยะ/พื้นที่':'Distance/area calculation','แรงดึง':'tension','แรงเฉือน':'shear',
'ปฏิสัมพันธ์แรงดึง–แรงเฉือนพร้อมกัน':'Tension–shear interaction','อัตราส่วน':'ratio','ช่วงตามขอบ':'width along edge','ช่วง':'span','ทิศ':'direction',
'สัญลักษณ์':'Symbol','ความหมาย':'Meaning','ค่า':'Value','เงื่อนไข':'Condition','ขีดจำกัด':'limit','ไม่เกินขีดจำกัด ใช้ค่าตามจริง':'within limit, actual value used',
'เรขาคณิตที่คำนวณจากพิกัด':'Geometry derived from coordinates','จุดกำเนิด (0,0) ที่ศูนย์กลางแผ่น':'origin (0,0) at plate center','จำนวน Anchor ที่ใช้งานจริง':'Number of active Anchors','นับจากพิกัดที่ป้อน':'counted from coordinates',
'พิกัด X ต่ำสุด/สูงสุดของกลุ่ม Anchor':'min/max X of Anchor group','พิกัด Y ต่ำสุด/สูงสุดของกลุ่ม Anchor':'min/max Y of Anchor group','ความกว้าง/สูงแผ่นคอนกรีตที่ป้อน':'entered concrete width/height','เทียบเท่า':'equivalent to','ระยะห่างรวมทิศ X':'total spacing in X',
'กำลังเหล็ก Anchor':'Anchor steel strength','กำลังจุดครากของเหล็ก Anchor':'Anchor steel yield strength','กำลังดึงประลัยของเหล็ก Anchor':'Anchor steel ultimate strength','เกรดที่เลือก':'selected grade','พื้นที่หน้าตัดประสิทธิผลรับแรงดึง':'effective tensile stress area','จากตาราง 1, ขนาด':'from Table 1, size',
'ต่อ Anchor 1 ดอก':'per single Anchor','ดอก)':'pcs)','กลุ่ม':'group','ไม่มี Group Effect สำหรับ Steel':'no group effect for steel','ตัวคูณ':'factor','จากทฤษฎี':'from theory',
'กำลังยึดเหนี่ยว':'Bond strength','หน่วยแรงยึดเหนี่ยว':'Bond stress','สภาพ':'condition','กำลังถอนตัว':'Pullout strength','กำลังกรวยคอนกรีตรับแรงดึง':'Concrete breakout in tension','กำลังกรวยคอนกรีตรับแรงเฉือน':'Concrete breakout in shear',
'กำลังต้านทานการระเบิดด้านข้าง':'Side-face blowout strength','กำลังง้างคอนกรีต':'Concrete pryout strength','สรุปผลตรวจสอบและผลรวมปฏิสัมพันธ์':'Summary and interaction sum','ทั้งสองอัตราส่วน':'both ratios','ใช้เกณฑ์ผลรวม':'use the sum criterion',
'เส้นผ่านศูนย์กลาง Anchor':'Anchor diameter','ความเยื้องศูนย์แรงดึง':'tension eccentricity','ความเยื้องศูนย์แรงเฉือน':'shear eccentricity','ต่อดอก':'per Anchor','พื้นที่ฉาย Anchor เดี่ยวไม่จำกัดขอบ':'projected area of a single Anchor without edges',
'จากระยะขอบจริงเทียบกับ':'from actual edges compared with','ทั้ง 4 ด้าน':'all 4 sides','ใช้':'use','เสมอ':'always','เป็น Adhesive':'is Adhesive','ตัวคูณ Breakout พื้นฐาน':'basic breakout factor',
'Anchor อยู่ใกล้ขอบ':'Anchor near edges','จำนวน 4 ด้าน':'4 sides','ใช้แทน':'used instead of','ในหัวข้อนี้':'in this section','ระยะขอบน้อยสุดใน 4 ทิศ':'smallest edge distance of 4 sides','เกณฑ์':'Criterion','และไม่ใช่ Adhesive':'and not Adhesive',
'ไม่เข้าเกณฑ์':'not applicable','ไม่มีขอบใดใกล้กว่า':'no edge closer than','ทิศทางแรงเฉือนที่เลือก':'selected shear direction','ระยะขอบในทิศนี้':'edge distance in this direction','ระยะขอบในทิศทางแรงเฉือน':'edge distance in shear direction','ตามที่เลือก':'as selected',
'ขอบข้าง':'side edges','ระยะขอบตั้งฉากทิศทางแรง':'edge distances perpendicular to load','ทั้งสองด้าน':'both sides','ระยะห่าง Anchor ขนานขอบที่รับแรง':'Anchor spacing parallel to loaded edge','ไม่ปรับ':'no modification','จากหัวข้อ 6 เป็นฐาน':'based on section 6','เนื่องจาก':'because',
'รวบรวมกำลังต้านทานที่ลดค่าแล้ว':'Collected design strengths','โหมดแรงดึงที่ใช้งานได้ทั้งหมด':'all applicable tension modes','โหมดแรงเฉือนที่ใช้งานได้ทั้งหมด':'all applicable shear modes','หากลึก':'if depth','หากตื้นกว่า':'if shallower',
'โหมดนี้ตรวจสอบเมื่อ':'This mode applies when','ที่มีหัวแบริ่งฝังลึกและอยู่ใกล้ขอบมาก':'with a bearing head is deep and very close to an edge','หรือเป็น Adhesive Anchor':'or it is an Adhesive Anchor','ไม่มีหัวแบริ่ง':'no bearing head','ตรวจครบทั้ง 4 ขอบ':'checks all 4 edges',
'ไม่คิดเหล็กเสริมขอบ':'no edge reinforcement','แต่ละ':'each',
/* ---- support ---- */
'ระบบออกแบบ Support เหล็ก':'Steel Support design system','เลือกรูปแบบมาตรฐาน':'choose a standard type','แบบ':'Type','แขนยื่นยึดผนัง':'wall cantilever arm','เหล็กยึดรั้ง (Tie) ด้านบน':'Tie on top','แขนยื่น':'cantilever arm','ค้ำยัน (Knee Brace) ด้านล่าง':'Knee brace below',
'เสาตั้งพื้น':'floor post','แขนยื่น (รูป Γ)':'cantilever (Γ shape)','รูปตัว T (แขนสองข้าง)':'T shape (two arms)','โหมดการทำงาน':'Working mode','พิมพ์รายการคำนวณ Support':'Print Support calculation',
'วิเคราะห์โครงสร้างและออกแบบ':'Structural analysis and design','เลือกหน้าตัดอัตโนมัติ':'automatic section selection','โหมดวิเคราะห์และออกแบบ':'Analysis and design mode','หน้าตัดเบาที่สุดที่ผ่าน':'lightest section that passes',
'ป้อนระยะ วัสดุ และแรง':'Enter distances, materials and loads','โปรแกรมวิเคราะห์ 2D แล้วเลือก':'the program analyses in 2D and selects',
'ระยะ รูปแบบจุดยึด และน้ำหนักบรรทุก':'Dimensions, supports and loads','ระยะผนัง → จุดต่อ Tie':'Wall → Tie joint','ระยะจุดต่อ Tie → จุดรับแรง':'Tie joint → load point','ระยะดิ่งระหว่างจุดยึดบน–ล่าง':'Vertical distance between top–bottom supports',
'จุดยึดแขนที่ผนัง/เสา':'Arm support at wall/column','จุด':'point','ยึดแน่น':'Fixed','แผ่นรับโมเมนต์':'plate takes moment','ยึดหมุน':'Pinned','แผ่นรับแรงเฉือน/ดึง':'plate takes shear/tension',
'รวมน้ำหนักตัวเหล็กเอง':'Include steel self-weight','ไม่รวม':'Exclude','เกณฑ์การโก่งตัวยอมให้':'Allowable deflection','ใช้งาน':'service','จุดรับแรง':'Load point','น้ำหนักคงที่':'dead load','น้ำหนักจร':'live load','แรงราบ':'horizontal force','ปลายแขน':'arm tip',
'ทิศแรง':'Load directions','เป็นแรงดิ่งลง':'act downward','เป็นแรงราบ':'is horizontal','คิดเป็นแรงจร ตัวคูณเดียวกับ L':'treated as live load, same factor as L','ชุดผสมแรง':'combinations','ตรวจการโก่งด้วย':'deflection checked with',
'วัสดุและหน้าตัดเหล็ก':'Materials and steel sections','ชนิดเหล็กรูปพรรณ':'Steel grade','ขึ้นรูปเย็น':'cold-formed','ท่อเหลี่ยม':'square tube','แขน (Arm) — ชนิดหน้าตัด':'Arm — section type','แขน (Arm) — ขนาด':'Arm — size','ออกแบบอัตโนมัติ':'auto design',
'การวางหน้าตัด (แกนรับดัด)':'Section orientation (bending axis)','แกนหลัก':'Major axis','แกนรอง':'Minor axis','เหล็กยึดรั้ง (Tie) — ชนิดหน้าตัด':'Tie — section type','เหล็กยึดรั้ง (Tie) — ขนาด':'Tie — size','เหล็กฉาก L':'Angle L','รับดึงเท่านั้น':'tension only',
'ชิ้นส่วนรับแรงอัด':'compression members','ของแขน':'of the arm','ช่วงไม่ค้ำยันด้านข้าง':'laterally unbraced length','ค่าเผื่อปลอดภัย':'safety allowance',
'จุดต่อ: แผ่นเหล็กยึดคอนกรีต รอยเชื่อม และ Bolt':'Connections: base plates, welds and Bolts','ทุกช่องเป็น Auto ค่ามาตรฐาน':'every field is Auto standard','ป้อนเฉพาะค่าหน้างาน':'enter site values only',
'ให้โปรแกรมกำหนดทั้งหมด (ค่ามาตรฐาน)':'Let the program set all (standard values)','คลังรายละเอียดจุดต่อ':'Connection detail library','แผ่น':'Plate','คลิกเพื่อแก้ไข':'click to edit','จุดต่อ':'Joint',
'คลิกรูปเพื่อเปิดรายละเอียด 2D/3D และแก้ไข':'Click a figure to open 2D/3D details and edit','คลิกสัญลักษณ์เพื่อแก้ค่านั้น':'click a symbol to edit that value','โปรแกรมกำหนดด้วยค่ามาตรฐาน':'program sets the standard value','กดเพื่อล็อกค่าปัจจุบัน':'tap to lock the current value',
'ความหนา':'Thickness','มม.':'mm','วัสดุแผ่นเหล็ก':'Plate material','ลดตามความหนา':'reduced by thickness','แผ่นที่ความหนาปัจจุบัน':'plate at current thickness',
'ระยะขอบแผ่น → แถว Anchor (ตาม N)':'Plate edge → Anchor row (along N)','ระยะขอบแผ่น → Anchor ริม (ตาม B)':'Plate edge → end Anchor (along B)','จำนวน Anchor ต่อแถว':'Anchors per row','แถว':'rows','แผ่นเหล็กยึด Tie':'Tie plate','Anchor ต่อแถว':'Anchors per row',
'เลือกจากตาราง':'choose from table','ความหนาผนัง/พื้นคอนกรีต':'Wall/slab thickness','ระยะขอบคอนกรีตรอบแผ่น':'Concrete edge around plate','ส่งไปตรวจ Anchor':'sent to Anchor check','ขนาดรอยเชื่อม Fillet':'Fillet weld size',
'แผ่นเหล็กหลัก':'Main plate','ตามแนวนอน':'horizontal','ตามแนวแขนดัด':'along the bending arm',
'แบบจำลองและผลวิเคราะห์ 2D':'2D model and analysis','รูปแบบ/ระยะ':'Geometry','ขอบ e':'Edge e','แผ่น B (cm) · อัตโนมัติ':'Plate B (cm) · auto','แผ่น N (cm) · อัตโนมัติ':'Plate N (cm) · auto','📏 ระยะมาตรฐาน':'📏 Standard spacing',' — กำหนด s และระยะขอบ e → แผ่นอัตโนมัติ':' — set s and edge e → plate auto',' — กำหนด s และระยะขอบ e → แผ่นอัตโนมัติ (แก้ได้)':' — set s and edge e → plate auto (editable)','ระยะจากขอบแผ่นถึงศูนย์ Bolt แถวริม ด้าน B':'Plate edge to centre of the outer Bolt row, B side','ระยะจากขอบแผ่นถึงศูนย์ Bolt แถวริม ด้าน N':'Plate edge to centre of the outer Bolt row, N side',' · พิมพ์ s หรือ e → แผ่นคำนวณให้ · พิมพ์ B/N เอง → e ปรับตาม':' · type s or e → plate is calculated · type B/N → e follows',' · เรียง Ratio มาก → น้อย':' · sorted by Ratio high → low','/t · ผล':'/t · result','📐 กลับ 2D':'📐 Back to 2D','🧊 ดู 3D':'🧊 View 3D','ตอนนี้แสดง 3D — กดเพื่อกลับไปรูป 2D (ผลที่เลือกและชุดแรงคงเดิม)':'Showing 3D — press to go back to the 2D drawing (selected result and combo kept)','ตอนนี้แสดง 2D — กดเพื่อดูภาพ 3D (ผลที่เลือกและชุดแรงคงเดิม)':'Showing 2D — press to view 3D (selected result and combo kept)','การโก่งตัว':'Deflection','โมเมนต์':'Moment','เฉือน':'Shear','แรงตามแกน':'Axial','ชุดแรง':'Combo',
'มองตามแนวแขน':'along the arm','ระนาบดัด':'bending plane','มุมมองไอโซ':'Iso view','หน้าตัดแสดงตามการวางที่เลือก':'section shown as oriented','อยู่ในระนาบดัด':'in the bending plane','หมุน 90°':'rotated 90°',
'แรงปฏิกิริยาที่จุดรองรับ':'Support reactions','แรงที่จุดยึดกระทำต่อโครงสร้าง':'forces from supports on the structure','น้ำหนักลงรวม':'total downward load','ถ้าเลือก':'if selected',
'ส่งทุกจุดยึด':'Send all anchor points','ไป Anchor พร้อมกัน':'to Anchor together','ส่งทุกจุด + แสดงพร้อมกัน':'Send all + show together','ส่งไปตรวจ/ออกแบบ Anchor':'Send to Anchor check/design','ดู 3D':'view 3D',
'แต่ละจุดมีผัง Bolt ระยะ และขนาดของตัวเอง':'each point has its own Bolt layout, distances and size','แก้/ออกแบบแยกกันได้':'edit/design separately','เลือกดูทีละจุดหรือพร้อมกัน':'view one at a time or together',
'แรงต่อ Anchor':'Force per Anchor','ส่งไปตรวจ ACI 318-25 บทที่ 17':'sent to ACI 318-25 Chapter 17 check','แผ่นติดผนัง':'wall plate','แรงตั้งฉากผนัง':'force normal to wall','ไม่มีแรงดึงใน Anchor':'no tension in Anchors',
'กรณีแรงถอน (Uplift)':'Uplift case','รับแรงดึงทั้งสองแถว':'both rows in tension','แถวที่':'row','ชิ้นส่วนรับแรงตามแนวแกน':'axial member','ความยาวรอยเชื่อมรวม':'total weld length','รับแรงเฉือน':'in shear','ตรวจ block shear/ระยะขอบเพิ่มเติมตาม':'also check block shear/edge distance per',
'เส้นรับเฉือน (เอว)':'shear line (web)','แกนอ่อน':'weak axis','ระยะ':'Distances','แรง':'Loads',
/* ---- mobile / misc ---- */
'เมนู':'Menu','มีเวอร์ชันใหม่ของโปรแกรม':'A new version is available','อัปเดต':'Update','ปิด':'Close','บันทึก':'Save','ยกเลิก':'Cancel','ลบ':'Delete','แก้ไข':'Edit','เปิด':'Open',
'ภาษา':'Language','ภาษาไทย':'Thai',
/* ---- v2.5.3 φ Table 17.5.3 + ตารางผลตรวจในรูป ---- */
'ความเหนียวเหล็ก Anchor (φ เหล็ก — ACI 2.3, Table 17.5.3)':'Anchor steel ductility (steel φ — ACI 2.3, Table 17.5.3)','อัตโนมัติตามเกรด':'Auto by grade',
'เหล็กเหนียว (Ductile) φ = 0.75 ดึง / 0.65 เฉือน':'Ductile steel φ = 0.75 tension / 0.65 shear','เหล็กเปราะ (Brittle) φ = 0.65 ดึง / 0.60 เฉือน':'Brittle steel φ = 0.65 tension / 0.60 shear',
'Anchor Category (Post-installed — จาก ESR ผลิตภัณฑ์)':'Anchor Category (post-installed — from product ESR)','φ คอนกรีต':'concrete φ',
'φ ที่ใช้: เหล็ก':'φ used: steel','ยืดตัว':'elongation','เหนียว':'ductile','เปราะ':'brittle','φ เหล็ก':'steel φ','Breakout เฉือน / Pryout':'Breakout shear / Pryout','Breakout ดึง':'Breakout tension',
'📋 ตารางในรูป':'📋 Table in figure','แสดง/ซ่อน ตารางในรูป':'Show/hide table in figure','☰ แถว':'☰ Rows','เพิ่ม / ลด แถวในตาราง':'Add / remove table rows',
'Input + GOVERN/ไม่ผ่าน':'Input + GOVERN/NG','ค่าเริ่มต้น':'Default',
'Input: Anchor · ขนาด · เกรดเหล็ก':'Input: Anchor · size · steel grade','Input: คอนกรีต f′c · hef · ha · สภาพ':'Input: concrete f′c · hef · ha · condition','Input: แผง · จำนวน · ระยะขอบ':'Input: panel · count · edge distance',
'สรุป φNn · φVn · DCR':'Summary φNn · φVn · DCR','ผลแต่ละ Load Case':'Each Load Case','สรุป · Governing':'Summary · Governing',
'เหล็ก ดึง (Steel T)':'Steel tension (Steel T)','ยึดเหนี่ยว (Bond T)':'Bond (Bond T)','ถอนตัว (Pullout T)':'Pullout (Pullout T)','กรวยคอนกรีต ดึง (Breakout T)':'Concrete breakout tension (Breakout T)',
'ระเบิดด้านข้าง (Blowout T)':'Side-face blowout (Blowout T)','เหล็ก เฉือน (Steel V)':'Steel shear (Steel V)','กรวยคอนกรีต เฉือน (Breakout V)':'Concrete breakout shear (Breakout V)','ง้างคอนกรีต (Pryout V)':'Pryout (Pryout V)',
'ไม่แตกร้าว-แห้ง':'uncracked-dry','ไม่แตกร้าว-เปียก':'uncracked-wet','ดับเบิลคลิกแถว → รายการคำนวณ':'Double-click a row → calculation',
/* ---- v2.5.4 ชุดทางเลือก ---- */
'🔀 เปรียบเทียบทางเลือก (Auto ±2)':'🔀 Compare options (Auto ±2)','ชุดทางเลือกการออกแบบ':'Design options','✔ ใช้แบบนี้':'✔ Use this',
'⭐ Auto (แนะนำ)':'⭐ Auto (recommended)','ดอกน้อยกว่า':'fewer anchors','ดอกมากกว่า':'more anchors','ทางเลือก':'Option',
'ผัง (แถว X × Y)':'Layout (rows X × Y)','จำนวน Anchor (ดอก)':'Number of anchors','แผ่นเหล็ก B × N × t (cm)':'Steel plate B × N × t (cm)',
't ที่ต้องการ (DG1 ฝั่งดึง)':'Required t (DG1 tension side)','DCR สูงสุด (ACI 17)':'Max DCR (ACI 17)','โหมดวิกฤต ดึง / เฉือน':'Governing mode tension / shear',
'Anchor: จำนวน × ยาว ≈ (cm)':'Anchors: qty × length ≈ (cm)','รูเจาะ Ø × ลึก (cm)':'Drill hole Ø × depth (cm)','หล่อฝัง (ไม่เจาะ)':'cast-in (no drilling)',
'กาว Adhesive ≈ (ml, +20%)':'Adhesive ≈ (ml, +20%)','น้ำหนักเหล็ก Anchor (kg)':'Anchor steel weight (kg)','น้ำหนักแผ่นเหล็ก (kg)':'Plate weight (kg)','น้ำหนักเหล็กรวม (kg)':'Total steel weight (kg)',
'ดัชนีต้นทุน':'Cost index','ช่องสีเขียว = ดีที่สุดของแถวนั้น':'Green cell = best in row','ผังเดิม':'existing layout','รายการ':'Item',
'จัดแผ่นให้อยู่กึ่งกลางกลุ่ม Bolt และครอบทุกดอก':'Center the plate on the bolt group and cover all bolts','ขยายแผ่นสมมาตรรอบ Member ให้ครอบ Bolt ทุกดอก':'Enlarge the plate symmetrically about the member to cover all bolts',
/* ---- v2.9.2 ศูนย์เอกสาร ---- */
'เอกสาร':'Documents','รายการคำนวณ ละเอียด':'Calc report (full)','รายการคำนวณ สรุป':'Calc report (summary)','ชุดแบบก่อสร้าง':'Construction drawings','แบบก่อสร้าง':'Drawings','ปริมาณ · ราคา':'Quantity · cost',
/* ---- v2.9.1 ชุดคำสั่งหน้าแก้ไข · เชื่อม Anchor ⇄ Support ---- */
'⇄ ส่งค่ากลับ Support':'⇄ Send back to Support','🔄 ดึงแรง':'🔄 Pull forces','🔄 ดึงแรงจาก Support':'🔄 Pull forces from Support','ตรวจสอบ':'Check','มุมมอง 3D':'3D view','เชื่อม Support':'Support link',
'📐 ตรงผัง 2D':'📐 Match 2D plan','🧊 ไอโซ':'🧊 Iso','⬇️ ด้านบน':'⬇️ Top','➡️ ด้านข้าง':'➡️ Side','⇄ เชื่อมกับ Anchor':'⇄ Linked to Anchor','ซิงก์แรงอัตโนมัติ':'Auto-sync forces','🔄 ส่งแรงไป Anchor':'🔄 Send forces to Anchor','⚓ ไปหน้า Anchor':'⚓ Go to Anchor',
/* ---- v2.9 Ribbon · แท็บป้อนค่า Anchor · ผลตรวจมีแท็บ ---- */
'ไฟล์':'File','ป้อนค่า':'Input','แสดงผล':'View','ช่วยเหลือ':'Help','โครงการ':'Project','ข้อมูลโครงการ':'Project info','พิมพ์ · ส่งต่อ':'Print · share','แอป':'App','พิมพ์':'Print',
'บันทึก Model':'Save Model','เปิด Model':'Open Model','จุดต่อที่บันทึก':'Saved joints','แท็บป้อนค่า':'Input tabs','แก้ไข':'Edit','แก้ไขเต็มจอ':'Full-screen edit','พิกัด Bolt':'Bolt coordinates',
'1. ชนิด · วัสดุ':'1. Type · material','2. ผัง · ขอบคอนกรีต':'2. Layout · concrete edges','3. แรงกระทำ':'3. Loads','ชิ้นที่เลือก':'Selected part','1. ระยะ · น้ำหนัก':'1. Geometry · loads','1ก. Load Case':'1a. Load Case','2. วัสดุ · หน้าตัด':'2. Material · section','3. จุดต่อ':'3. Joint',
'ผลตรวจ · รายงาน':'Results · report','สรุปผลตรวจ':'Check summary','เปรียบเทียบโหมด':'Mode comparison','ปฏิสัมพันธ์ T–V':'T–V interaction','รายการคำนวณ':'Calculation sheet','รูป':'Figure','รูป 2D / 3D':'2D / 3D figure','ผลย่อ · Ratio':'Brief · Ratio','ผลละเอียด':'Detailed','แบบจำลอง 2D':'2D model','คู่มือ':'Manual','คู่มือการใช้งาน':'User manual',
'📝 ป้อนค่า — Anchor to Concrete':'📝 Design input — Anchor to Concrete','1. ชนิด Anchor · วัสดุ':'1. Anchor type · material','2. ผัง Anchor · ขอบคอนกรีต · โหมด':'2. Anchor layout · concrete edges · mode','3. แรงกระทำ · Load Case':'3. Loads · Load Case',
'สรุปผลตรวจ — ทุก Load Case':'Check summary — all Load Cases','เปรียบเทียบกำลังแต่ละโหมด':'Strength by failure mode','ปฏิสัมพันธ์แรงดึง–แรงเฉือน':'Tension–shear interaction','รายการคำนวณโดยละเอียด':'Detailed calculation',
'📋 ผลการตรวจสอบ · รายงาน — Anchor to Concrete':'📋 Check results · report — Anchor to Concrete','🧾 รายการคำนวณ — สมการ + แทนค่า':'🧾 Calculation — equations + values','✅ ผลการตรวจสอบรวม · แรงปฏิกิริยา · รายการคำนวณ':'✅ Overall check result · reactions · calculation',
'📋 ข้อมูลโครงการและผู้ออกแบบ (Project Information)':'📋 Project Information','✔ ตกลง':'✔ OK','ค่าใช้ในหัวรายการคำนวณ (รายงาน) และหน้าพิมพ์ทันทีที่พิมพ์':'Values are used in the report header and printout as you type',
'คลิกชิ้นส่วนในรูป = ตั้งค่าชิ้นนั้น · ดับเบิลคลิก = หน้าแก้ไขเต็มจอ':'Click a part in the figure = set its values · double-click = full-screen editor','🔍 แก้ไขเต็มจอที่ชิ้นนี้':'🔍 Full-screen edit of this part','✖ ยกเลิกการเลือก':'✖ Clear selection',
'🧱 คอนกรีตรองรับ':'🧱 Base concrete','▭ แผ่นเหล็ก':'▭ Steel plate','⚓ Anchor #1':'⚓ Anchor #1','ความหนาคอนกรีต ha':'Concrete thickness ha','แก้ระยะขอบ':'Edit edge distances','แก้ความหนาแผ่น':'Edit plate thickness','แก้ชนิด · วัสดุ':'Edit type · material','แก้ขนาด · hef':'Edit size · hef',
'① ทางเลือก ±2 (DCR)':'① Options ±2 (DCR)','② ป้อน / แก้ค่า':'② Input / edit','③ ตรวจสอบ · ใช้':'③ Check · apply','③ ตรวจสอบ · ใช้ในแบบ':'③ Check · apply to design','✔ ใช้ในแบบ · ปิด':'✔ Apply · close','● ใช้อยู่':'● in use',
/* ---- v2.8.2 แท็บสร้าง/แก้ไข Model ---- */
'📝 ป้อนค่า':'📝 Design input','0. รูปแบบ · โหมด':'0. Type · mode','ชิ้นที่เลือก (Assign)':'Selected part (Assign)','ยังไม่ได้เลือกชิ้นส่วน':'No part selected','บันทึก Model Support':'Save Support Model','รูปแบบโครงสร้าง · โหมดการทำงาน — ระบบออกแบบ Support เหล็ก':'Structure type · working mode — Steel Support design system','คลิก = ใช้รูปแบบนี้และคำนวณใหม่ทันที':'click = use this type and recompute',
'สร้าง / แก้ไข Model — ระบบออกแบบ Support เหล็ก':'Create / edit Model — Steel Support design system','สร้าง/แก้ไข Model':'Create/edit Model','สร้าง Model 3 ขั้น':'Create Model (3 steps)','โหมดการทำงาน · พิมพ์':'Working mode · print','คลิก = ใช้รูปแบบนี้ · ดับเบิลคลิก = สร้าง Model 3 ขั้น':'click = use this type · double-click = create Model in 3 steps',
/* ---- v2.8.1 หน้าตัดประหยัด ±2 ---- */
'ประหยัดสุด':'Most economical','ไม่มีขนาดที่ผ่าน':'No passing size',
/* ---- v2.8 ส่งค่าไป Anchor · แท็บแผงเด้ง · ชั้นการแสดง 2D/3D ---- */
'ส่งค่าไปออกแบบ Anchor':'Send values to Anchor design','🚀 ส่งค่าไปออกแบบ Anchor to Concrete':'🚀 Send values to Anchor to Concrete design','① รวบรวมแรงที่จุดยึด':'① Collect support forces','② ตรวจค่ารายละเอียด':'② Check details','③ ทะลุมิติไป Anchor':'③ Warp to Anchor',
'↩ ย้อนกลับ':'↩ Back','✔ ตกลง ส่งไปออกแบบ':'✔ OK, send to design','↩ ย้อนกลับไป Support':'↩ Back to Support','ส่งจุดยึด:':'Send point:','ค่าที่ส่งไป':'Values sent','ตรวจค่ารายละเอียดก่อนส่ง':'Detail check before sending',
'รูปแบบ Support':'Support type','การติดตั้ง':'Mounting','หน้าตัดที่ยึด':'Attached section','จำนวน Anchor':'Number of anchors','Load Case วิกฤต':'Governing load case','คอนกรีต กว้าง × ยาว':'Concrete width × length',
'📝 ข้อมูลออกแบบ':'📝 Design input','🎯 Assign':'🎯 Assign','(ดับเบิลคลิกในรูป)':'(double-click in model)','3. จุดต่อ · แผ่นยึด · รอยเชื่อม · Bolt':'3. Connections · plates · welds · bolts',
'แสดง:':'Show:','📏 ระยะ / ขนาด':'📏 Dimensions','➡️ แรง N / V':'➡️ Forces N / V','🧊 คอนกรีตโปร่งใส':'🧊 X-ray concrete','🔺 กรวยแตกหัก':'🔺 Breakout cone','🔢 เลข Anchor · แกน':'🔢 Anchor no. · axes',
/* ---- v2.7 Assign · หน้าแก้ไข 3 ขั้น · Model ---- */
'📝 ข้อมูลออกแบบ (Assign)':'📝 Design input (Assign)','🆕 สร้าง / แก้ Model':'🆕 New / edit model','💾 บันทึก Model':'💾 Save model','📂 Model ที่บันทึกไว้':'📂 Saved models','🔩 จุดต่อที่บันทึกไว้':'🔩 Saved joints',
'Model ยังไม่ได้บันทึก':'Model not saved yet','⚙️ ตั้งค่า 3 ขั้น (ดับเบิลคลิก)':'⚙️ 3-step setup (double-click)','✖ ยกเลิกเลือก':'✖ Clear selection','💾 บันทึกจุดต่อนี้':'💾 Save this joint','📂 ใช้จุดต่อที่เลือก':'📂 Use selected joint',
'① เลือกรูปแบบ':'① Choose type','② ป้อน / แก้ค่า':'② Enter / edit values','③ 🔄 ตรวจสอบ · ✔ ใช้':'③ 🔄 Check · ✔ Use','② ตั้งชื่อ + ป้อนค่า':'② Name + values','③ 💾 บันทึก · ▶ วิเคราะห์':'③ 💾 Save · ▶ Analyze',
'◀ ก่อนหน้า':'◀ Back','ถัดไป ▶':'Next ▶','✖ ปิด':'✖ Close','ชื่อ Model':'Model name','💾 บันทึกเป็นชื่อใหม่':'💾 Save as new','▶ ส่งไปวิเคราะห์ / ออกแบบ':'▶ Send to analysis / design','💾 บันทึกทับ':'💾 Overwrite',
'📂 เปิดแก้ไข':'📂 Open & edit','📄 สำเนา':'📄 Copy','🗑 ลบ':'🗑 Delete','ยืนยันลบ?':'Confirm delete?','⬇ Export ทั้งหมด (.json)':'⬇ Export all (.json)','⬆ Import':'⬆ Import','📂 ใช้กับ Model นี้':'📂 Use with this model',
'🏗️ สร้าง / แก้ Model Support':'🏗️ New / edit support model','📂 ที่บันทึกไว้ในเครื่อง':'📂 Saved on this device','🔧 ออกแบบอัตโนมัติ (เลือกหน้าตัดให้)':'🔧 Auto design (pick sections)','✍ ตรวจตามค่าที่ป้อน':'✍ Check as entered',
'ใช้อยู่':'In use','ชนิดหน้าตัด':'Section type','ขนาด':'Size','เกรดเหล็ก':'Steel grade','การวางหน้าตัด':'Orientation',
/* ---- v2.6 แผ่นรวม + แก้ไขทางเลือก ---- */
'🔗 รวมเป็นแผ่นเดียว':'🔗 Merge into one plate','↔ แยกกลับเป็น 2 แผ่น':'↔ Split back to 2 plates','⚙️ อัตโนมัติ (รวมเมื่อซ้อน)':'⚙️ Auto (merge when overlapping)','⚙️ อัตโนมัติ':'⚙️ Auto',
'แยก 2 แผ่น (A, D)':'2 separate plates (A, D)','แผ่นรวมแผ่นเดียว':'Single merged plate','จำนวนแผ่น':'No. of plates','จำนวน Anchor (ดอก)':'No. of anchors','✏️ แก้ไขแผ่นรวมเต็มจอ':'✏️ Edit merged plate full screen',
'✏️ แก้ไขแล้วใช้':'✏️ Edit & use','✔ ใช้ในแบบ':'✔ Use in design','↩ ยกเลิก (กลับค่าเดิม)':'↩ Cancel (restore)','🔗 แผ่นรวม':'🔗 Merged plate',
/* ---- v2.5.5 จุดต่อ Bolt + อัปเดต/ตรวจสอบ ---- */
'🔄 อัปเดต / ตรวจสอบ':'🔄 Update / Check','✔ ปิด':'✔ Close','✖ ยกเลิก':'✖ Cancel','🔄 อัปเดตแล้วปิด':'🔄 Update & close','ปิดโดยไม่ตรวจ':'Close without checking','ปิดโดยไม่บันทึก':'Close without saving',
'✎ แก้ค่าแล้วยังไม่ได้กดอัปเดต / ตรวจสอบ':'✎ Values edited but not updated / checked yet','✎ แก้ค่าแล้ว — กด 🔄 อัปเดต / ตรวจสอบ':'✎ Edited — press 🔄 Update / Check','ยังไม่ได้กดตรวจสอบ':'Not checked yet','ตรวจล่าสุด':'Last check',
'🔩 รูปแบบ Bolt จุดต่อ…':'🔩 Joint bolt pattern…','อย่างง่าย — นับจำนวน Bolt':'Simple — bolt count only','① เลือกรูปแบบ':'① Choose pattern','② ป้อน/แก้ค่าและพิกัด':'② Enter/edit values & coordinates','◀ ① เลือกรูปแบบ':'◀ ① Choose pattern',
'1 แนว ตามแรง':'1 line along force','2 แนว ขนาน':'2 parallel lines','ตาราง แถว × แนว':'Grid rows × lines','กำหนดพิกัดเอง':'Custom coordinates','อย่างง่าย (เดิม)':'Simple (legacy)',
'Extended 4 ดอก':'Extended 4-bolt','Extended 8 ดอก':'Extended 8-bolt','Flush 4 ดอก':'Flush 4-bolt','Flush 6 ดอก':'Flush 6-bolt',
'ขนาด Bolt':'Bolt size','ระยะห่างตามแรง s (cm)':'Pitch along force s (cm)','ระยะห่างแถว s (cm)':'Row pitch s (cm)','ระยะห่างขวาง g (cm)':'Gauge g (cm)','ระยะขอบปลาย e (cm)':'End distance e (cm)','ระยะขอบข้าง e_s (cm)':'Side edge e_s (cm)',
'แผ่นกว้าง B (cm)':'Plate width B (cm)','แผ่นยาว H (cm)':'Plate length H (cm)','แผ่นสูง H (cm)':'Plate height H (cm)','➕ เพิ่ม Bolt':'➕ Add bolt','📐 จัดแผ่นครอบ Bolt':'📐 Fit plate to bolts',
'📊 ตรวจทันที (ร่าง)':'📊 Live check (draft)','รายการตรวจ (AISC 360-22)':'Check (AISC 360-22)','📝 รายการคำนวณ (แทนค่าทีละขั้น)':'📝 Calculation (step-by-step substitution)',
'ระยะห่าง Bolt ต่ำสุด':'Minimum bolt spacing','ระยะขอบต่ำสุด':'Minimum edge distance','ระยะห่าง/ขอบสูงสุด':'Maximum spacing/edge','แบกทาน/ฉีกขาดรอบรู ทั้งกลุ่ม':'Bearing/tearout at holes, whole group',
'ร่างยังไม่ได้นำไปใช้':'Draft not applied yet','ใช้ในแบบแล้ว':'Applied to design','ค่าปัจจุบันในแบบ':'Current design values','ความหนา End Plate':'End plate thickness','กลุ่ม Bolt แบบยืดหยุ่น':'elastic bolt group',
/* v2.14.6–2.14.7 */
'⚙️ ชุดคำสั่งแสดงผล':'⚙️ Display commands','🧭 มุมมอง':'🧭 View','📊 ผลที่แสดง':'📊 Result shown','⚖️ ชุดแรง (Load Combination)':'⚖️ Load combination','🧭 มุมมองรูป':'🧭 Figure view','🛠️ เครื่องมือในรูป':'🛠️ Figure tools','แรง · ค่า · ป้าย · ระยะ · แก้ไข':'forces · values · labels · dims · edit','🧊 มุมมอง 3D · หน้าคอนกรีต':'🧊 3D view · concrete face','👁 ชั้นแสดงใน 3D':'👁 3D layers','◀ ย้อนกลับ':'◀ Back','ไปต่อ ▶':'Next ▶','✕ ยกเลิก':'✕ Cancel','✔ ตกลง':'✔ OK','ขั้น':'Step','✔ ใช้ค่าที่ป้อนแล้ว':'✔ Values applied','↩️ ยกเลิก — คืนค่าเดิมแล้ว':'↩️ Cancelled — values restored','✕ ปิดแผง (ไม่มีค่าที่เปลี่ยน)':'✕ Panel closed (no changes)',
};
const TH=/[฀-๿]/;
let KEYS=null, RX=null;
function prep(){ if(RX) return; KEYS=Object.keys(D).sort((a,b)=>b.length-a.length);
  RX=new RegExp(KEYS.map(k=>k.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('|'),'g'); }
// แปลเฉพาะวลีที่ไม่ติดกับอักษรไทยตัวอื่น (ภาษาไทยไม่เว้นวรรค → กันการแปลกลางคำ)
function tr(s){ if(!s||state.lang!=='en'||!TH.test(s)) return s; prep();
  return s.replace(RX,(m,off,str)=>{ const a=str[off-1], z=str[off+m.length]; return (a&&TH.test(a))||(z&&TH.test(z))?m:D[m]; }); }
const state={lang:'th', stats:{nodes:0,left:0}};
const ORIG=new WeakMap(), ATTR=new WeakMap();
const SKIP_SEL='#helpApp,script,style,textarea,.i18n-skip';
function trNode(n){
  const p=n.parentElement; if(!p||p.closest(SKIP_SEL)) return;
  const v=n.nodeValue; if(!TH.test(v)) return;
  if(!ORIG.has(n)) ORIG.set(n,v);
  const t=tr(v); if(t!==v){ n.nodeValue=t; state.stats.nodes++; } if(TH.test(t)) state.stats.left++;
}
function trAttrs(el){ if(el.closest(SKIP_SEL)) return; ['placeholder','title'].forEach(a=>{ const v=el.getAttribute(a); if(v&&TH.test(v)){ const o=ATTR.get(el)||{}; if(!(a in o)) o[a]=v; ATTR.set(el,o); el.setAttribute(a,tr(v)); } }); }
function walk(root){ if(!root) return; if(root.nodeType===3){ trNode(root); return; } if(root.nodeType!==1&&root.nodeType!==9&&root.nodeType!==11) return;
  const doc=root.ownerDocument||root; const it=doc.createTreeWalker(root,4); let n; while((n=it.nextNode())) trNode(n);
  if(root.querySelectorAll){ if(root.getAttribute&&(root.hasAttribute('placeholder')||root.hasAttribute('title'))) trAttrs(root); root.querySelectorAll('[placeholder],[title]').forEach(trAttrs); } }
function restoreAll(){ const it=document.createTreeWalker(document.body,4); let n; while((n=it.nextNode())){ if(ORIG.has(n)){ n.nodeValue=ORIG.get(n); ORIG.delete(n); } }
  document.querySelectorAll('[placeholder],[title]').forEach(el=>{ const o=ATTR.get(el); if(o){ Object.keys(o).forEach(a=>el.setAttribute(a,o[a])); ATTR.delete(el); } }); }
let obs=null, pend=new Set(), tmr=null;
function flush(){ tmr=null; const list=[...pend]; pend.clear(); list.forEach(n=>{ if(n.isConnected) walk(n); }); paint(); }
function observe(on){
  if(typeof MutationObserver!=='function') return;
  if(!on){ if(obs){ obs.disconnect(); obs=null; } return; }
  if(obs) return;
  obs=new MutationObserver(ms=>{ if(state.lang!=='en') return; ms.forEach(m=>{ if(m.type==='characterData') pend.add(m.target); else m.addedNodes.forEach(x=>pend.add(x)); }); if(!tmr) tmr=setTimeout(flush,40); });
  obs.observe(document.body,{childList:true,subtree:true,characterData:true});
}
/* ---- ปุ่มธง + ป้ายสถานะ ---- */
function ui(){
  if(document.getElementById('langBar')) return;
  const b=document.createElement('div'); b.id='langBar'; b.className='lang-bar i18n-skip';
  b.innerHTML=`<button type="button" class="lang-btn" data-lang="th" title="ภาษาไทย"><span class="flag">🇹🇭</span> TH</button><button type="button" class="lang-btn" data-lang="en" title="English"><span class="flag">🇬🇧</span> EN</button><span class="lang-status" id="langStatus" role="status" aria-live="polite"></span>`;
  b.addEventListener('click',e=>{ const x=e.target.closest('[data-lang]'); if(x) set(x.dataset.lang); });
  const host=document.querySelector('header .header-inner')||document.querySelector('header')||document.body; host.appendChild(b);
}
function paint(){
  document.querySelectorAll('#langBar .lang-btn').forEach(x=>x.classList.toggle('active',x.dataset.lang===state.lang));
  const s=document.getElementById('langStatus'); if(!s) return;
  s.classList.toggle('en',state.lang==='en');
  s.innerHTML=state.lang==='en'?`<span class="dot"></span>🇬🇧 English mode · ${state.stats.nodes} texts translated`:`<span class="dot"></span>🇹🇭 ภาษาไทย (ต้นฉบับ)`;
  document.documentElement.lang=state.lang;
}
function redrawAll(){ try{ if(typeof root.update==='function') root.update(); }catch(e){} try{ document.dispatchEvent(new Event('i18n:change')); }catch(e){} }
function set(l){
  l=l==='en'?'en':'th'; const ch=l!==state.lang; state.lang=l;
  try{ localStorage.setItem('appLang',l); }catch(e){}
  if(l==='en'){ state.stats={nodes:0,left:0}; walk(document.body); observe(true); }
  else { observe(false); restoreAll(); }
  document.body.classList.toggle('lang-en',l==='en');
  if(ch) redrawAll(); paint();
  if(ch&&root.MobileApp&&MobileApp.toast) MobileApp.toast(l==='en'?'🇬🇧 English':'🇹🇭 ภาษาไทย');
}
function init(){ ui(); let l='th'; try{ l=localStorage.getItem('appLang')||'th'; }catch(e){} if(l==='en') set('en'); else paint(); }
root.I18N={set,tr,init,get lang(){ return state.lang; },get stats(){ return Object.assign({},state.stats); },dict:D};
if(typeof document!=='undefined'){ if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',()=>setTimeout(init,0)); else setTimeout(init,0); }
})(typeof window!=='undefined'?window:globalThis);
