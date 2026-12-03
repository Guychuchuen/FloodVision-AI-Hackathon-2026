
from pathlib import Path
import subprocess, os
root=Path.cwd(); here=root/'.floodvision-build'; here.mkdir(exist_ok=True)
chrome=Path(r'C:\Program Files (x86)\Google\Chrome\Application\chrome.exe')
original=(root/'index.html').read_text(encoding='utf-8')
base=original.replace('<head>', f'<head><base href="{root.as_uri()}/">',1)
for mode, size in [('command','1440,1080'),('driver','640,1020')]:
    page=here/(mode+'.html')
    js=f"<script>window.addEventListener('DOMContentLoaded',()=>{{document.querySelector('#{mode}-mode').click();}});</script>"
    page.write_text(base.replace('</body>', js+'</body>'), encoding='utf-8')
    try:
        cmd=[str(chrome),'--headless=new','--disable-gpu','--disable-background-networking','--no-first-run','--disable-crash-reporter','--force-device-scale-factor=1','--virtual-time-budget=1800',f'--user-data-dir={here/"chrome-profile"}',f'--window-size={size}',f'--screenshot={here/(mode+".png")}',page.as_uri()]
        p=subprocess.run(cmd,capture_output=True,timeout=24)
        print(mode,p.returncode,p.stderr[-500:].decode(errors='replace'))
    except Exception as e:
        print(repr(e))

