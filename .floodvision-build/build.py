
from pathlib import Path
from io import BytesIO
from zipfile import ZipFile, ZIP_DEFLATED
from xml.sax.saxutils import escape
from xml.etree import ElementTree as ET
from PIL import Image, ImageDraw, ImageFont, ImageOps
import re

root=Path.cwd()
build=root/'.floodvision-build'
W,H=960,540
NAVY='102438'; DARK='0B1929'; INK='11263A'; WHITE='FFFFFF'; MUTE='455C73'
PALE='F1F5FA'; LINE='D4E0EC'; BLUE='1D55E8'; CYAN='62DEFD'; YEL='FFD55A'
GREEN='167347'; ORANGE='B74B15'; RED='B72D36'; ICE='A9BDD1'
fontdir=Path(r'C:\Windows\Fonts')
a='http://schemas.openxmlformats.org/drawingml/2006/main'
p='http://schemas.openxmlformats.org/presentationml/2006/main'
r='http://schemas.openxmlformats.org/officeDocument/2006/relationships'
ns=f'xmlns:a="{a}" xmlns:r="{r}" xmlns:p="{p}"'
group='<p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr><p:grpSpPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/><a:chOff x="0" y="0"/><a:chExt cx="0" cy="0"/></a:xfrm></p:grpSpPr>'
def em(n): return str(round(n*12700))
def fill(c): return f'<a:solidFill><a:srgbClr val="{c}"/></a:solidFill>' if c else '<a:noFill/>'
def outline(c=None,w=1): return f'<a:ln w="{em(w)}">{fill(c)}</a:ln>'
road=root/'public'/'cctv-bangkok-side.png'
sheets=[]
issues=[]
media={}
def jpg_crop(path,w,h):
    image=Image.open(path).convert('RGB')
    image=ImageOps.fit(image,(round(w*1.65),round(h*1.65)),method=Image.Resampling.LANCZOS,centering=(.5,.55))
    buf=BytesIO(); image.save(buf,'JPEG',quality=91,optimize=True)
    return buf.getvalue()

class Slide:
    def __init__(self,background=PALE):
        self.img=Image.new('RGB',(W,H),'#'+background)
        self.draw=ImageDraw.Draw(self.img)
        self.bg=background
        self.parts=[]
        self.images=[]
        sheets.append(self)
    def transform(self,x,y,w,h):
        assert x>=0 and y>=0 and x+w<=W+.001 and y+h<=H+.001,(len(sheets),x,y,w,h)
        return f'<a:xfrm><a:off x="{em(x)}" y="{em(y)}"/><a:ext cx="{em(w)}" cy="{em(h)}"/></a:xfrm>'
    def nv(self,label,txt=False):
        id=len(self.parts)+2
        return f'<p:nvSpPr><p:cNvPr id="{id}" name="{escape(label)}"/><p:cNvSpPr{" txBox="+chr(34)+"1"+chr(34) if txt else ""}/><p:nvPr/></p:nvSpPr>'
    def shape(self,x,y,w,h,c=None,edge=None,ew=1,geom='rect'):
        self.parts.append(f'<p:sp>{self.nv(geom)}<p:spPr>{self.transform(x,y,w,h)}<a:prstGeom prst="{geom}"><a:avLst/></a:prstGeom>{fill(c)}{outline(edge,ew)}</p:spPr></p:sp>')
        coords=(x,y,x+w-1,y+h-1)
        fc='#'+c if c else None; ec='#'+edge if edge else None
        if geom=='ellipse': self.draw.ellipse(coords,fill=fc,outline=ec,width=round(ew))
        else: self.draw.rectangle(coords,fill=fc,outline=ec,width=round(ew))
    def text(self,x,y,w,h,text,size=20,color=INK,bold=False,align='l'):
        xml=[]
        lines=text.split('\n')
        height=h/len(lines)
        font=ImageFont.truetype(str(fontdir/('LeelaUIb.ttf' if bold else 'LeelawUI.ttf')),round(size))
        for i,t in enumerate(lines):
            run=f'<a:r><a:rPr lang="th-TH" sz="{round(size*100)}" b="{int(bold)}" dirty="0">{fill(color)}<a:latin typeface="Leelawadee UI"/><a:ea typeface="Leelawadee UI"/><a:cs typeface="Leelawadee UI"/></a:rPr><a:t xml:space="preserve">{escape(t)}</a:t></a:r>'
            xml.append(f'<a:p><a:pPr algn="{align}"><a:lnSpc><a:spcPts val="{round(height*100)}"/></a:lnSpc><a:spcAft><a:spcPts val="0"/></a:spcAft></a:pPr>{run}<a:endParaRPr lang="th-TH" sz="{size*100}"/></a:p>')
            length=self.draw.textlength(t,font=font)
            if length>w: issues.append((len(sheets),t,round(length),w))
            left=x+(w-length)/2 if align=='ctr' else x+w-length if align=='r' else x
            self.draw.text((left,y+height*i+height/2),t,fill='#'+color,font=font,anchor='lm')
        self.parts.append(f'<p:sp>{self.nv("Text",True)}<p:spPr>{self.transform(x,y,w,h)}<a:prstGeom prst="rect"><a:avLst/></a:prstGeom><a:noFill/>{outline()}</p:spPr><p:txBody><a:bodyPr wrap="none" lIns="0" rIns="0" tIns="0" bIns="0" anchor="ctr"><a:noAutofit/></a:bodyPr><a:lstStyle/>{"".join(xml)}</p:txBody></p:sp>')
    def picture(self,x,y,w,h,path):
        blob=jpg_crop(path,w,h)
        key=(str(path),w,h)
        name=media.setdefault(key,(f'image{len(media)+1}.jpg',blob))[0]
        self.images.append(name)
        id=len(self.parts)+2
        self.parts.append(f'<p:pic><p:nvPicPr><p:cNvPr id="{id}" name="Bangkok CCTV scene" descr="ภาพถนนกรุงเทพฯ จากเว็บต้นแบบ"/><p:cNvPicPr><a:picLocks noChangeAspect="1"/></p:cNvPicPr><p:nvPr/></p:nvPicPr><p:blipFill><a:blip r:embed="rId{len(self.images)+1}"/><a:stretch><a:fillRect/></a:stretch></p:blipFill><p:spPr>{self.transform(x,y,w,h)}<a:prstGeom prst="rect"><a:avLst/></a:prstGeom></p:spPr></p:pic>')
        self.img.paste(Image.open(BytesIO(blob)).resize((w,h),Image.Resampling.LANCZOS),(x,y))
    def xml(self):
        return f'<p:sld {ns}><p:cSld><p:bg><p:bgPr>{fill(self.bg)}<a:effectLst/></p:bgPr></p:bg><p:spTree>{group}{"".join(self.parts)}</p:spTree></p:cSld><p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr></p:sld>'

def footer(s,n,dark=False):
    s.shape(48,493,864,1,'395267' if dark else LINE)
    s.text(48,500,570,23,'FLOODVISION AI   /   AI & ROBOTIC HACKATHON 2026',11,ICE if dark else MUTE,True)
    s.text(850,500,62,23,f'{n:02} / 08',11,ICE if dark else MUTE,True,'r')

def head(s,n,kicker,title,sub='',dark=False):
    s.text(48,32,864,22,kicker,13,CYAN if dark else BLUE,True)
    s.text(48,59,864,61,title,38,WHITE if dark else INK,True)
    if sub: s.text(48,122,864,38,sub,18,ICE if dark else MUTE)
    footer(s,n,dark)

# 01 — Cover
s=Slide(DARK)
s.picture(452,0,508,484,road)
s.shape(452,307,508,3,CYAN)
s.shape(480,27,200,30,DARK)
s.text(491,28,178,28,'ภาพถนนจำลองจาก CCTV',13,WHITE,True)
s.shape(48,103,53,4,CYAN)
s.text(48,56,397,31,'AI & ROBOTIC HACKATHON 2026',15,CYAN,True)
s.text(47,132,405,78,'FloodVision AI',52,WHITE,True)
s.text(49,223,380,100,'ประเมินระดับน้ำท่วมถนน\nจากกล้อง CCTV ที่มีอยู่',33,WHITE,True)
s.text(49,350,370,64,'ใช้ล้อรถเป็นจุดอ้างอิง เพื่อช่วยตัดสินใจ\nว่าควรใช้เลนไหนหรือเปลี่ยนเส้นทาง',18,ICE)
footer(s,1,True)

# 02 — Problem
s=Slide()
head(s,2,'โจทย์ของทีม','เห็นน้ำท่วมแล้ว ยังต้องรู้ว่ารถผ่านได้ไหม','ระดับน้ำบนถนนอาจต่างกันในแต่ละเลน และส่งผลต่อรถแต่ละประเภทต่างกัน')
s.shape(48,194,405,247,NAVY)
s.text(68,213,365,38,'คำถามที่ต้องตอบให้เร็ว',21,CYAN,True)
s.text(68,266,365,134,'น้ำลึกแค่ไหน?\nเลนไหนควรเลี่ยง?\nรถประเภทไหนผ่านได้?',26,WHITE,True)
for y,role,msg in [(195,'ศูนย์ควบคุม','ดูความลึกแยกตามเลนและสถานะรถ\nเพื่อสื่อสารจุดที่ควรเลี่ยง'),(320,'ผู้ขับขี่','รับคำเตือนและดูทางเลี่ยง\nก่อนถึงจุดน้ำท่วม')]:
    s.shape(478,y,434,110,WHITE,LINE)
    s.shape(478,y,4,110,BLUE)
    s.text(498,y+11,370,29,role,20,BLUE,True)
    s.text(498,y+43,390,52,msg,17,MUTE)

# 03 — Method
s=Slide(DARK)
head(s,3,'แนวคิดการประเมิน','ใช้ล้อรถเป็นจุดอ้างอิง','ออกแบบสำหรับกล้องมุมด้านข้างที่มองเห็นล้อและแนวน้ำ',True)
s.shape(48,186,389,251,'172D43')
s.text(66,195,353,29,'ภาพอธิบายหลักการ',16,ICE,True)
s.shape(173,232,135,135,'0A1725','6C879F',3,'ellipse')
s.shape(204,263,73,73,'698399',None,1,'ellipse')
s.shape(66,308,353,69,'234967')
s.shape(66,307,353,3,CYAN)
s.shape(173,231,135,77,None,YEL,3)
s.text(73,379,338,41,'กรอบเหลือง = ส่วนล้อที่พ้นน้ำ\nเส้นฟ้า = แนวน้ำ',14,WHITE)
for y,no,title,msg in [
    (186,'1','ตรวจจับรถและส่วนล้อที่พ้นน้ำ','ใช้ภาพจากกล้องจราจรเดิม'),
    (269,'2','ประเมินความลึกจากล้อ','ต้องเทียบสเกลภาพและมุมกล้อง'),
    (352,'3','สรุปความลึกแยกตามเลน','ใช้ค่ามัธยฐานจากรถหลายคัน')]:
    s.shape(466,y,446,72,'172D43')
    s.text(481,y+12,42,43,no,25,CYAN,True,'ctr')
    s.text(536,y+6,358,32,title,20,WHITE,True)
    s.text(536,y+38,358,27,msg,15,ICE)

# 04 — states
s=Slide()
head(s,4,'ข้อมูลจำลอง','สามสถานการณ์ในเดโม','ศูนย์ควบคุมและหน้าผู้ขับขี่ใช้ข้อมูลสถานการณ์ชุดเดียวกัน')
for i,(name,num,lanes,action,accent,pale) in enumerate([
    ('ถนนแห้งปกติ','0',('0','0','0'),'ผ่านได้ทุกช่องทาง',GREEN,'E2F3E9'),
    ('ท่วมเลนซ้าย','18',('18','10','4'),'รถเก๋งควรเลี่ยงเลนซ้าย',ORANGE,'FBECDD'),
    ('น้ำท่วมวิกฤต','28',('28','21','14'),'รถเก๋ง / EV ห้ามผ่าน',RED,'F9E5E7')]):
    x=48+i*292
    s.shape(x,186,280,263,WHITE,LINE)
    s.shape(x,186,280,6,accent)
    s.text(x+15,205,250,33,name,20,accent,True)
    s.text(x+15,240,111,81,num,57,accent,True)
    unit={'0':57,'18':85,'28':85}[num]
    s.text(x+unit,277,125,35,'ซม. สูงสุด',16,MUTE)
    for j,(lane,value) in enumerate(zip(('ซ้าย','กลาง','ขวา'),lanes)):
        lx=x+15+j*85
        s.shape(lx,328,75,62,pale)
        s.text(lx,332,75,19,lane,12,accent,True,'ctr')
        s.text(lx,353,75,30,value+' ซม.',17,accent,True,'ctr')
    s.text(x+15,404,250,28,action,17,INK,True)

# 05 — control view
s=Slide()
head(s,5,'ศูนย์ควบคุม','ดูภาพกล้องพร้อมข้อมูลรายเลน','ตัวอย่างจากสถานการณ์น้ำท่วมวิกฤตที่แยกอโศกมนตรี')
s.picture(48,182,545,246,road)
s.shape(48,326,545,3,CYAN)
s.shape(48,369,545,2,CYAN)
s.shape(60,194,172,26,DARK)
s.text(66,196,160,21,'CCTV-BKK-042   /   จำลอง',11,WHITE,True)
s.text(48,433,545,28,'ภาพประกอบจากฉากกล้องในต้นแบบ',13,MUTE)
s.shape(613,182,299,246,WHITE,LINE)
s.text(632,194,255,31,'ระดับน้ำสูงสุด',18,MUTE,True)
s.text(629,221,90,66,'28',48,RED,True)
s.text(702,245,105,32,'ซม.',20,RED,True)
for y,label,depth,c in [(292,'เลนซ้าย','28 ซม.',RED),(328,'เลนกลาง','21 ซม.',ORANGE),(364,'เลนขวา','14 ซม.',GREEN)]:
    s.shape(632,y-2,260,1,LINE)
    s.text(632,y,143,29,label,17,INK)
    s.text(782,y,110,29,depth,17,c,True,'r')
s.text(632,398,260,24,'มีกราฟแนวโน้มและประวัติแจ้งเตือน',12,MUTE)

# 06 — driver view
s=Slide()
head(s,6,'มุมมองผู้ขับขี่','เตือนก่อนถึงจุดน้ำท่วม','ใช้คำเตือนที่อ่านได้เร็ว พร้อมแผนที่ทางเลี่ยงในหน้าจอมือถือ')
s.shape(65,178,271,286,NAVY)
s.shape(72,185,257,271,WHITE)
s.text(83,192,236,30,'FloodVision AI',18,INK,True)
s.shape(83,227,235,32,RED)
s.text(91,229,218,27,'น้ำท่วมวิกฤตข้างหน้า 500 ม.',15,WHITE,True)
s.shape(83,266,235,105,'EAF3EA')
s.shape(102,287,181,9,'CCD9D7')
s.shape(130,277,11,73,'CCD9D7')
s.shape(266,276,10,72,'CCD9D7')
s.shape(124,291,133,5,RED)
s.shape(248,297,5,40,GREEN)
s.shape(135,333,118,5,GREEN)
s.shape(133,304,5,34,GREEN)
s.text(90,345,220,20,'แดง: จุดน้ำท่วม   เขียว: ทางเลี่ยง',10,MUTE,True)
s.text(83,377,235,26,'แยกอโศกมนตรี · 28 ซม.',16,INK,True)
s.text(83,408,235,28,'รถเก๋ง / EV ห้ามผ่าน',17,RED,True)
for y,title,msg in [
    (198,'จุดเสี่ยงและระดับน้ำ','แสดงจุดที่ต้องระวังกับความลึกสูงสุด'),
    (281,'คำแนะนำตามประเภทรถ','แสดงสถานะการผ่านและเส้นทางเลี่ยงจำลอง'),
    (364,'ภาพล่าสุดและข้อความแจ้งเตือน','แสดงภาพจากกล้อง และจำลองข้อความ LINE')]:
    s.shape(371,y+4,5,58,BLUE)
    s.text(388,y,524,30,title,21,INK,True)
    s.text(388,y+32,524,27,msg,17,MUTE)

# 07 — demo sequence
s=Slide(DARK)
head(s,7,'ลำดับเดโม','จากถนนแห้งถึงแจ้งเตือนวิกฤต','เปิด index.html แล้วเลือกกล้องแยกอโศกมนตรี',True)
for i,(num,title,detail,c) in enumerate([
    ('0','เริ่มที่ถนนแห้ง','ให้เห็นว่าทั้งสามเลนผ่านได้',CYAN),
    ('18','สลับเป็นท่วมเลนซ้าย','ชี้แนวน้ำ กรอบล้อ และค่าแต่ละเลน',YEL),
    ('28','สลับเป็นน้ำท่วมวิกฤต','ดูแจ้งเตือน แล้วเปิดหน้าผู้ขับขี่','FF9399')]):
    y=178+i*79
    s.shape(48,y,864,67,'172D43')
    s.text(64,y+3,76,58,num,34,c,True,'ctr')
    s.text(145,y+19,42,36,'ซม.',16,ICE)
    s.text(203,y+4,680,30,title,21,WHITE,True)
    s.text(203,y+34,680,26,detail,15,ICE)
s.text(48,427,864,35,'เมื่อเข้าฉากวิกฤต ระบบจะแสดงการส่งแจ้งเตือนจำลองและบันทึกในประวัติ',15,CYAN)

# 08 — readiness
s=Slide()
head(s,8,'สถานะโครงการ','จากเดโมสู่การทดสอบภาคสนาม','เป้าหมายคือประเมินน้ำท่วมจากกล้องจราจรเดิม โดยไม่ต้องติดเซนเซอร์วัดน้ำเพิ่ม')
for x,title,accent,bg,items in [
    (48,'สิ่งที่เดโมได้ตอนนี้',BLUE,WHITE,[
        'สลับสถานการณ์และกล้องตัวอย่าง',
        'ดูภาพจำลอง ระดับน้ำ และคำแนะนำ',
        'เล่น MP4 จากเครื่องและจำลองการแจ้งเตือน']),
    (488,'สิ่งที่ต้องทดสอบต่อ',GREEN,WHITE,[
        'สอบเทียบกล้องและทดสอบการตรวจจับล้อ',
        'เทียบผลประเมินกับความลึกที่วัดจริง',
        'ทดสอบตอนฝนตก กลางคืน และรถบังล้อ'])]:
    s.shape(x,185,424,209,bg,LINE)
    s.shape(x,185,424,5,accent)
    s.text(x+18,199,389,41,title,23,accent,True)
    for i,t in enumerate(items):
        yy=252+i*42
        s.shape(x+20,yy+10,7,7,accent)
        s.text(x+36,yy,365,29,t,16,INK)
s.shape(48,414,864,52,'E3EDFF')
s.text(65,420,830,38,'ค่าระดับน้ำในเดโมมาจากสถานการณ์ที่เลือก และยังไม่ผ่านการตรวจสอบกับค่าที่วัดจริง',16,BLUE,True)

# Package
def rel(entries):
    return '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'+''.join(
        f'<Relationship Id="rId{i}" Type="{r}/{kind}" Target="{target}"/>' for i,kind,target in entries)+'</Relationships>'
ct='http://schemas.openxmlformats.org/package/2006/content-types'
mtype='application/vnd.openxmlformats-officedocument.presentationml.'
overrides=[('/ppt/presentation.xml',mtype+'presentation.main+xml'),('/ppt/slideMasters/slideMaster1.xml',mtype+'slideMaster+xml'),('/ppt/slideLayouts/slideLayout1.xml',mtype+'slideLayout+xml'),('/ppt/theme/theme1.xml','application/vnd.openxmlformats-officedocument.theme+xml')]
overrides.extend((f'/ppt/slides/slide{i}.xml',mtype+'slide+xml') for i in range(1,len(sheets)+1))
color_map='<p:clrMap bg1="lt1" tx1="dk1" bg2="lt2" tx2="dk2" accent1="accent1" accent2="accent2" accent3="accent3" accent4="accent4" accent5="accent5" accent6="accent6" hlink="hlink" folHlink="folHlink"/>'
theme_file=Path(r'C:\Program Files\Microsoft Office\root\Document Themes 16\Archway.thmx')
out=root/'FloodVision AI - Hackathon 2026.pptx'
with ZipFile(theme_file) as theme, ZipFile(out,'w',ZIP_DEFLATED) as zip:
    def write(name,data):
        if isinstance(data,str): data=('<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'+data).encode()
        zip.writestr(name,data)
    types='<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="jpg" ContentType="image/jpeg"/>'
    types+=''.join(f'<Override PartName="{key}" ContentType="{value}"/>' for key,value in overrides)
    write('[Content_Types].xml',f'<Types xmlns="{ct}">{types}</Types>')
    write('_rels/.rels',rel([(1,'officeDocument','ppt/presentation.xml')]))
    ids=''.join(f'<p:sldId id="{255+i}" r:id="rId{i+1}"/>' for i in range(1,len(sheets)+1))
    write('ppt/presentation.xml',f'<p:presentation {ns}><p:sldMasterIdLst><p:sldMasterId id="2147483648" r:id="rId1"/></p:sldMasterIdLst><p:sldIdLst>{ids}</p:sldIdLst><p:sldSz cx="{em(W)}" cy="{em(H)}" type="screen16x9"/><p:notesSz cx="6858000" cy="9144000"/><p:defaultTextStyle/></p:presentation>')
    write('ppt/_rels/presentation.xml.rels',rel([(1,'slideMaster','slideMasters/slideMaster1.xml')]+[(i+1,'slide',f'slides/slide{i}.xml') for i in range(1,len(sheets)+1)]))
    write('ppt/slideMasters/slideMaster1.xml',f'<p:sldMaster {ns}><p:cSld name="FloodVision"><p:spTree>{group}</p:spTree></p:cSld>{color_map}<p:sldLayoutIdLst><p:sldLayoutId id="2147483649" r:id="rId1"/></p:sldLayoutIdLst><p:txStyles><p:titleStyle/><p:bodyStyle/><p:otherStyle/></p:txStyles></p:sldMaster>')
    write('ppt/slideMasters/_rels/slideMaster1.xml.rels',rel([(1,'slideLayout','../slideLayouts/slideLayout1.xml'),(2,'theme','../theme/theme1.xml')]))
    write('ppt/slideLayouts/slideLayout1.xml',f'<p:sldLayout {ns} type="blank" preserve="1"><p:cSld name="Blank"><p:spTree>{group}</p:spTree></p:cSld><p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr></p:sldLayout>')
    write('ppt/slideLayouts/_rels/slideLayout1.xml.rels',rel([(1,'slideMaster','../slideMasters/slideMaster1.xml')]))
    theme_data=theme.read(next(name for name in theme.namelist() if re.fullmatch(r'theme/theme/theme1.xml',name)))
    write('ppt/theme/theme1.xml',theme_data)
    for i,s in enumerate(sheets,1):
        write(f'ppt/slides/slide{i}.xml',s.xml())
        write(f'ppt/slides/_rels/slide{i}.xml.rels',rel([(1,'slideLayout','../slideLayouts/slideLayout1.xml')]+[(j,'image',f'../media/{name}') for j,name in enumerate(s.images,2)]))
    for name,blob in media.values(): write('ppt/media/'+name,blob)
with ZipFile(out) as zip:
    assert zip.testzip() is None
    for name in zip.namelist():
        if name.endswith(('.xml','.rels')): ET.fromstring(zip.read(name))
    assert len([name for name in zip.namelist() if re.fullmatch(r'ppt/slides/slide\d+.xml',name)])==8
contact=Image.new('RGB',(1304,1496),'#BAC8D7')
for i,s in enumerate(sheets):
    contact.paste(s.img.resize((640,360),Image.Resampling.LANCZOS),(8+i%2*648,8+i//2*372))
contact.save(build/'contact.jpg',quality=94)
print('Layout width checks:',issues)
print(out.name,out.stat().st_size)

