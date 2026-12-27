# 앱 전체를 파일 하나로 묶는다: python3 bundle.py → 칠성구.html (다른 기기에 보내서 열어 볼 때 쓴다)
import re, base64, pathlib
root = pathlib.Path(__file__).parent
read = lambda f: (root / f).read_text(encoding='utf8')
html = read('index.html')
html = re.sub(r'<link rel="manifest"[^>]*>\n', '', html)
icon = base64.b64encode((root / 'icon-192.png').read_bytes()).decode()
html = re.sub(r'<link rel="icon"[^>]*>', lambda m: f'<link rel="icon" href="data:image/png;base64,{icon}">', html)
html = re.sub(r'<link rel="apple-touch-icon"[^>]*>\n', '', html)
html = re.sub(r'<link rel="stylesheet" href="app\.css[^>]*>', lambda m: '<style>\n' + read('app.css') + '</style>', html)
html = re.sub(r'<script src="([\w.]+\.js)[^"]*"></script>', lambda m: '<script>\n' + read(m[1]).replace('</script', '<\\/script') + '</script>', html)
assert 'src="' not in re.sub(r'<script>.*?</script>', '', html, flags=re.S), '묶이지 않은 파일이 있습니다'
(root / '칠성구.html').write_text(html, encoding='utf8')
print('칠성구.html', len(html) // 1024, 'KB')
