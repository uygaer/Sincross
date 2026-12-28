"""Produce one self-contained distribution, no packages or network required."""
from pathlib import Path
import re,base64
root=Path(__file__).resolve().parent
def read(file):
    return (root/file).read_text(encoding='utf-8')
css=re.sub(r'url\((fonts/[^)]+)\)',lambda m:'url(data:font/ttf;base64,'+base64.b64encode((root/m[1]).read_bytes()).decode()+')',read('style.css'))
page=read('index.html').replace('<link rel="stylesheet" href="style.css">','<style>\n'+css+'\n</style>')
page=re.sub(r'<script src="(src/[^"]+)"></script>',lambda m:'<script>\n'+read(m[1])+'\n</script>',page)
for name in ('shell','normal','orm','detail'):
    f='assets/'+name+'.jpg'
    page=page.replace(f,'data:image/jpeg;base64,'+base64.b64encode((root/f).read_bytes()).decode())
logo='assets/logo.webp'
page=page.replace(logo,'data:image/webp;base64,'+base64.b64encode((root/logo).read_bytes()).decode())
page+='\n<!-- Barlow Condensed\n'+read('fonts/OFL.txt').replace('--','==')+'\n-->\n'
(root/'Sincross-v1.2.2.html').write_text(page,encoding='utf-8')
