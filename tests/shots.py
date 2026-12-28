# 갤럭시 S25 울트라 / 탭 S7 FE / 탭 S10 FE 화면 점검과 설명서용 화면 저장 (서버는 run.sh와 같은 포트)
import asyncio,os,re
src=open(os.path.dirname(os.path.abspath(__file__))+'/play.py',encoding='utf-8').read().replace('asyncio.run(main())','');exec(src)
O='/tmp/tls/s/';os.makedirs(O,exist_ok=True)
DEV={'s25':(412,780,3),'s7L':(1280,690,2),'s7P':(800,1170,2),'s10L':(1152,610,2),'s10P':(720,1042,2)}
async def mk2(b,n,d):
    w,h,r=DEV[d];c=await b.new_context(viewport={'width':w,'height':h},is_mobile=True,has_touch=True,device_scale_factor=r)
    p=await c.new_page();p.on('pageerror',lambda e:(F.append(str(e)),print('ERR',e)));await p.goto(U);await p.fill('#nm',n);return p
CHK="""()=>{const o=[];if(document.documentElement.scrollWidth>innerWidth)o.push('가로 넘침');for(const e of document.querySelectorAll('button,a.btn')){const r=e.getBoundingClientRect();if(r.width&&(r.right>innerWidth+1||r.left<-1))o.push('화면 밖 '+e.textContent.trim());if(r.width&&r.height<40)o.push('작은 버튼 '+Math.round(r.height)+' '+e.textContent.trim())}
 for(const e of document.querySelectorAll('.bd button,.nav button,.seg button'))if(e.scrollWidth>e.clientWidth+1)o.push('글자 잘림 '+e.textContent.trim());return[...new Set(o)].slice(0,6)}"""
async def go():
    async with async_playwright() as pw:
        b=await pw.chromium.launch(executable_path='/usr/bin/google-chrome')
        ds=['s25','s7L','s10L','s7P'];nm=['아빠','엄마','첫째','둘째'];ps=[]
        for d,n in zip(ds,nm):ps.append(await mk2(b,n,d))
        h=ps[0];
        for p,d in zip(ps,ds):await p.screenshot(path=O+f'{d}_home.png');await p.click('text=설정');await p.wait_for_timeout(150);await p.screenshot(path=O+f'{d}_dev.png');await p.click('text=닫기')
        await h.click('text=방 만들기');await W(h,"S&&S.phase==='lobby'");code=await h.evaluate('S.code')
        for i,p in enumerate(ps[1:]):
            await p.click('text=방 들어가기')
            if i==0:await p.set_viewport_size({'width':412,'height':780});await p.wait_for_timeout(300);await p.fill('#cd','4826');await p.screenshot(path=O+'g_join.png');await p.set_viewport_size({'width':DEV['s7L'][0],'height':DEV['s7L'][1]});await p.wait_for_timeout(300)
            await p.fill('#cd',code);await p.click('text=들어가기');await W(p,'S')
        await W(h,'S.seats.length===4');await h.evaluate("op({t:'set',al:1,tm:0});$('#toast').innerHTML='';$('.code').textContent='4826'");await h.screenshot(path=O+'g_lobby.png',full_page=True);await h.click('text=사건 설정');await h.screenshot(path=O+'g_cfg.png');await h.click('text=닫기');await h.evaluate("op({t:'set',tm:1})")
        await h.evaluate("op({t:'set',al:6});op({t:'set',seed:%d})"%SEED)
        await h.wait_for_timeout(300);await h.evaluate("$('#toast').innerHTML=''")
        for p,d in zip(ps,ds):await p.screenshot(path=O+f'{d}_lobby.png',full_page=True);print(d,'lobby',await p.evaluate(CHK))
        for p,d in zip(ps,ds):await p.click('text=사건 설정');await p.wait_for_timeout(100);await p.screenshot(path=O+f'{d}_cfg.png');print(d,'cfg',await p.evaluate(CHK));await p.click('text=닫기')
        await h.evaluate("document.querySelector('[data-a=open]').click()")
        for p,d in zip(ps,ds):await W(p,"S.phase==='brief'");await p.screenshot(path=O+f'{d}_brief.png',full_page=True)
        for p in ps:await p.click('text=준비 완료')
        for p in ps:await W(p,"S.phase==='play'")
        print('계획',await h.evaluate("theCase().plan.join('')+' '+theCase().title"),[await p.evaluate("theCase().seats[NET.me].logs.map(i=>theCase().logs[i].kind).join()") for p in ps])
        for p,d in zip(ps,ds):await p.screenshot(path=O+f'{d}_log0.png')
        for p,d in zip(ps,ds):
            if await p.locator('[data-a^="clk:"]').count():await h.evaluate("op({t:'evt',src:'ref',l:[{k:theCase().ref.k,t:theCase().ref.t}]})");await p.wait_for_timeout(200);await p.locator('[data-a^="clk:"]').first.click();await p.wait_for_timeout(100);await p.screenshot(path=O+f'{d}_clk.png');print(d,'clk',await p.evaluate(CHK));await p.click('text=닫기')
        for p,d in zip(ps,ds):
            await p.evaluate(SOLVE,True);await p.evaluate("theCase().logs.forEach(l=>l.e.forEach(e=>{}))")
            for x in await p.locator('text=모두 올리기').all():await x.click()
        await h.wait_for_timeout(400)
        await h.evaluate("for(const x of theCase().say)apply(0,{t:'mark',l:[{id:'y'+x.p+'/y',s:x.s,p:x.p,r:x.r,k:'say'}]});apply(0,{t:'mark',l:[{id:'n1/n',s:4,p:1,r:-1,k:'memo',n:'카드만 있었을지도'}]})")
        await h.evaluate("S.tws[0].at=0;S.ltw;S.tws[0].t=3");
        for p in ps:await W(p,'!!S.ix')
        for p in ps:await p.evaluate("$('#toast').innerHTML=''")
        for p,d in zip(ps,ds):await p.screenshot(path=O+f'{d}_twist.png')
        await h.evaluate("S.ix=null;push()");await h.wait_for_timeout(300)
        for t in ['log','doc','board','ans']:
            for p,d in zip(ps,ds):
                if await p.locator(f'[data-a="tab:{t}"]').count()==0:continue
                await p.click(f'[data-a="tab:{t}"]');await p.wait_for_timeout(80);await p.evaluate("$('#toast').innerHTML=''");await p.screenshot(path=O+f'{d}_{t}.png');r=await p.evaluate(CHK);print(d,t,r)
        # 글자 크기 최대
        for p,d in zip(ps,ds):
            await p.evaluate("ACT.zoom(1.2)")
            for t in ['log','board','ans']:
                if await p.locator(f'[data-a="tab:{t}"]').count():await p.click(f'[data-a="tab:{t}"]');print(d,'확대',t,await p.evaluate(CHK));await p.screenshot(path=O+f'{d}_z_{t}.png')
            await p.evaluate("ACT.zoom(1)")
        # 다른 크기로 회전
        for i,(d) in [(2,'s10P'),(3,'s7L')]:
            await ps[i].set_viewport_size({'width':DEV[d][0],'height':DEV[d][1]});await ps[i].wait_for_timeout(200)
            for t in ['log','board']:
                if await ps[i].locator(f'[data-a="tab:{t}"]').count():await ps[i].click(f'[data-a="tab:{t}"]');await ps[i].wait_for_timeout(80);await ps[i].screenshot(path=O+f'{d}r_{t}.png');print(d,t,await ps[i].evaluate(CHK))
        # 뒤로 가기 보호
        await h.go_back();await h.wait_for_timeout(300);await h.screenshot(path=O+'s25_leave.png');print('뒤로 가기 후 게임 유지',await h.evaluate("!!S&&UI.sheet==='leave'"))
        await b.close();print('오류',F)
SEED=int(sys.argv[1]) if len(sys.argv)>1 else 77
asyncio.run(go())
