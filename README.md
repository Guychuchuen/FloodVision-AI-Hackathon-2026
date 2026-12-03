# FloodVision AI

ต้นแบบเว็บแอปสำหรับเดโมระบบประเมินระดับน้ำจากกล้อง CCTV ในงาน AI & Robotic Hackathon 2026

## เปิดเดโม

เปิด `index.html` ในเบราว์เซอร์ แล้วเลือกกล้องหรือสถานการณ์ 0, 18 หรือ 28 ซม. สลับไปที่ **แจ้งเตือนผู้ขับขี่** เพื่อดูหน้าจอมือถือและเส้นทางเลี่ยงจำลอง

ใน **ศูนย์ควบคุม** ภาพกล้องมุมด้านข้างแสดงเส้นสีฟ้าตรงแนวน้ำและกรอบสีเหลืองรอบส่วนของล้อที่โผล่พ้นน้ำ เมื่อสลับสถานการณ์ เส้นน้ำและกรอบล้อจะเปลี่ยนตามความลึกของแต่ละเลน

กด **อัปโหลดวิดีโอ** เพื่อเลือกไฟล์ MP4 จากเครื่อง แล้วกด **คืนภาพจำลอง** เพื่อกลับไปยังภาพกล้องที่มีกรอบ AI เคลื่อนไหว วิดีโอเปิดจากเครื่องและค่าประเมินอิงสถานการณ์ที่เลือก ปุ่มส่ง LINE / Telegram จะเพิ่มรายการในประวัติและแสดงการแจ้งเตือนจำลอง

แอปใช้ HTML, CSS และ JavaScript พร้อม Canvas และ SVG จึงเปิดแบบออฟไลน์ได้ทันที พร้อมฟอนต์สำรองของระบบ

## ภาพประกอบ

ฉากกล้องมุมด้านข้างอยู่ที่ `public/cctv-bangkok-side.png` สร้างด้วย ImageGen แบบในตัว โดยใช้คำสั่งนี้

> Photorealistic wide landscape 16:9 clean plate for a Bangkok three-lane flooded-road CCTV simulation using animated car sprites to be added later. Exactly SIDE ON across the road, looking perpendicular to traffic from a fixed elevated camera angled down about 25 degrees, an orthographic-feeling view. Traffic lanes go perfectly HORIZONTAL across the entire frame from left to right, with lane markings exactly horizontal. Composition calibration: bottom 65% (y=34%-100%) is three empty asphalt lanes and their edges; broken white dividers at approximately y=56% and 77%, sidewalk and barriers along a horizontal line at y=34%. Top third shows lush roadside tropical trees, concrete sidewalk and assorted Bangkok buildings in overcast daylight. Wide road courses from entire left edge to entire right edge, no vanishing point down the road, no junction, little sky. Empty road, no vehicles, no people, no inundation yet, subtly damp dark neutral gray textured asphalt, moderate contrast. Authentic static urban CCTV footage feel, high clarity, no watermark, no timestamp, no graphic text or interface.
