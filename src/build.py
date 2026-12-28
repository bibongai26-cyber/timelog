"""src/ 를 합쳐 index.html 한 파일로 만듭니다: python3 src/build.py"""
import pathlib
s=pathlib.Path(__file__).parent;r=lambda f:(s/f).read_text(encoding='utf-8')
js=''.join('<script>'+r(f).replace('</script','<\\/script')+'</script>\n' for f in ['lib/peerjs.min.js'])
js+='<script>\n'+'\n'.join(r(f) for f in ['data.js','engine.js','net.js','ui.js'])+'\n</script>'
h=r('index.html').replace('/*CSS*/',r('style.css')).replace('<!--JS-->',js)
(s.parent/'index.html').write_text(h,encoding='utf-8');print('index.html',len(h.encode()),'bytes')
