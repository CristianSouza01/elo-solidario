# Monta uma cópia do app que usa o Firebase falso, para teste local.
import shutil, re, pathlib
raiz = pathlib.Path(__file__).resolve().parent
site = raiz / 'site'
if site.exists(): shutil.rmtree(site)
shutil.copytree(raiz.parent / 'public', site)
h = (site / 'index.html').read_text()
h = re.sub(r'<script src="https://www\.gstatic\.com/[^"]+"></script>\n', '', h)
h = h.replace('<script src="config.js"></script>', '<script src="mock-firebase.js"></script>\n<script src="config.js"></script>')
(site / 'index.html').write_text(h)
shutil.copy(raiz / 'mock-firebase.js', site / 'mock-firebase.js')
c = (site / 'config.js').read_text().replace('apiKey: ""', 'apiKey: "teste"')
(site / 'config.js').write_text(c)
(site / 'sw.js').write_text('// desligado nos testes\n')
print('ok', site)
