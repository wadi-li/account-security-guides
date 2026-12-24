"""Вставляет фрагмент раздела в index.html и обновляет локальные данные."""
from pathlib import Path
import subprocess,sys
root=Path(__file__).resolve().parents[1]
subprocess.run([sys.executable,str(root/'scripts/build-yubikey-data.py')],check=True)
p=root/'index.html'
s=p.read_text(encoding='utf-8-sig')
start='<!-- YUBIKEY START -->'
end='<!-- YUBIKEY END -->'
fragment=(root/'assets/yubikey-section.html').read_text(encoding='utf-8-sig')
block=start+'\n'+fragment+'\n'+end
if start in s:
 s=s[:s.index(start)]+block+s[s.index(end)+len(end):]
else:
 s=s.replace('</main>',block+'\n</main>')
if 'href="#yubikey"' not in s:
 s=s.replace('<a href="#guides">Инструкции</a>','<a href="#guides">Инструкции</a>\n   <a href="#yubikey">YubiKey</a>')
if 'assets/yubikey.css' not in s:
 s=s.replace('</head>','<link rel="stylesheet" href="assets/yubikey.css">\n</head>')
if 'assets/yubikey.js' not in s:
 s=s.replace('</body>','<script src="assets/yubikey-data.js"></script>\n<script src="assets/yubikey.js"></script>\n</body>')
p.write_text(s,encoding='utf-8')

