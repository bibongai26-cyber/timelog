"""그림 설명서 만들기: python3 guide/build.py  → guide/guide.pdf (저장소에는 올리지 않음) (화면 사진은 tests/shots.py로 다시 찍어 guide/img에 넣음)"""
import asyncio,pathlib
from playwright.async_api import async_playwright
D=pathlib.Path(__file__).parent
async def m():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome' if pathlib.Path('/usr/bin/google-chrome').exists() else None);g=await b.new_page();await g.goto((D/'guide.html').as_uri())
        print('넘친 쪽',await g.evaluate("[...document.querySelectorAll('section')].map((s,i)=>[i+1,s.scrollHeight-s.clientHeight,s.scrollWidth-s.clientWidth]).filter(x=>x[1]>1||x[2]>1)"))
        await g.pdf(path=str(D/'guide.pdf'),prefer_css_page_size=True,print_background=True,tagged=True);await b.close()
asyncio.run(m())
