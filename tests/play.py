# 여러 기기 동시 플레이 시험: bash tests/run.sh
import asyncio,os,sys
from playwright.async_api import async_playwright
U='http://127.0.0.1:8090/index.html?peerhost=127.0.0.1&peerport=9000';O='/tmp/tls/';os.makedirs(O,exist_ok=True);F=[]
def ok(c,m):
    print(('PASS ' if c else 'FAIL ')+m)
    if not c:F.append(m)
async def mk(b,n,w=390,h=844):
    c=await b.new_context(viewport={'width':w,'height':h},is_mobile=True,has_touch=True,device_scale_factor=1.5)
    p=await c.new_page();p.on('pageerror',lambda e:(F.append(n+' '+str(e)),print('ERR',n,e)));await p.goto(U);await p.fill('#nm',n);return p
async def W(p,f,t=20000):
    try:await p.wait_for_function(f,timeout=t);return True
    except Exception:print('  대기 실패',f);return False
async def room(b,n,diff,seed=None):
    h=await mk(b,'방장');await h.click('text=방 만들기');await W(h,"S&&S.phase==='lobby'");code=await h.evaluate('S.code');ps=[h]
    for i in range(1,n):
        p=await mk(b,'수사관'+str(i),*((820,1180) if i==2 else (390,844)));await p.click('text=방 들어가기');await p.fill('#cd',code);await p.click('text=들어가기');await W(p,"S&&S.phase==='lobby'");ps.append(p)
    await W(h,f"S.seats.length==={n}");await h.evaluate(f"op({{t:'set',diff:{diff}}})")
    if seed:await h.evaluate(f"op({{t:'set',seed:{seed}}})")
    return h,ps
async def start(h,ps):
    await h.click('text=사건 열기')
    for p in ps:await W(p,"S.phase==='brief'")
    await ps[1].screenshot(path=O+'brief.png',full_page=True)
    for p in ps:await p.click('text=준비 완료')
    for p in ps:await W(p,"S.phase==='play'")
SOLVE="""(right)=>{const c=theCase(),s=NET.me,L=loc();for(const li of c.seats[s].logs){const l=c.logs[li];L.off[li]=l.off;if(l.adm!==null)L.off[li+'b']=l.off2;
 c.sus.forEach((x,i)=>{L.tag[li+':'+(l.kind==='cctv'?lookKey(x):l.kind==='card'?x.card:x.nick)]=i})}
 for(const k of['ap','door'])if(c.codes[k])c.codes[k].forEach((v,i)=>L.rc[v]=i);
 L.pick[s]={};c.seats[s].q.forEach((q,j)=>{const a=answerOf(c,q);L.pick[s][j]=right?a:(a+1)%5});saveL();render()}"""
async def seal(ps,right=True):
    for p in ps:
        await p.evaluate(SOLVE,right);await p.click('nav >> text=제출');await p.click('text=답을 봉인하기')
async def main():
    async with async_playwright() as pw:
        b=await pw.chromium.launch(executable_path='/usr/bin/google-chrome' if os.path.exists('/usr/bin/google-chrome') else None)
        for n,d,seed in [(4,1,77),(3,0,5),(5,2,1234)]:
            h,ps=await room(b,n,d,seed)
            if n==4:
                await h.evaluate("op({t:'set',cf:{et:1}})");await h.screenshot(path=O+'lobby.png',full_page=True)
            await start(h,ps);print('조합',await h.evaluate("theCase().plan.join('')"))
            same=[await p.evaluate("JSON.stringify([theCase().K,theCase().T,theCase().title])") for p in ps];ok(len(set(same))==1,f'{n}인: 모든 기기가 같은 사건')
            ok(await h.evaluate("theCase().wit.every(w=>w.type!=='wit'||theCase().seats[theCase().logs[w.li].seat].docs.every(d=>d.eid!==w.eid))"),f'{n}인: 시계 단서는 다른 사람이 가짐')
            for i,p in enumerate(ps):
                await p.screenshot(path=O+f'log{n}_{i}.png',full_page=True)
                ov=await p.evaluate("document.documentElement.scrollWidth-innerWidth");ok(ov<=0,f'{n}인 {i+1}번: 가로 넘침 없음 {ov}')
            await ps[1].click('nav >> text=자료');await ps[1].screenshot(path=O+f'doc{n}.png',full_page=True)
            if n==4:
                w=None
                for p in ps:
                    await p.click('nav >> text=내 기록')
                    if w is None and await p.evaluate("theCase().seats[NET.me].logs.some(i=>!theCase().logs[i].ok&&theCase().logs[i].e.some(e=>e.type==='event'))"):w=p
                tr=await w.evaluate("(()=>{const c=theCase(),li=c.seats[NET.me].logs.find(i=>!c.logs[i].ok&&c.logs[i].e.some(e=>e.type==='event')),e=c.logs[li].e.find(e=>e.type==='event');return[e.id,Math.floor(e.t),li]})()")
                await ps[0].evaluate("op({t:'evt',src:'ref',l:[{k:theCase().ref.k,t:theCase().ref.t}]})")
                await w.locator(f'[data-a="clk:{tr[0]}"]').first.click();d=await w.evaluate("Math.floor(theCase().logs[%d].e.find(e=>e.id==='%s').t)-UI.sheet.cur"%(tr[2],tr[0]))
                for _ in range(abs(d)//10):await w.click(f'[data-a="clkstep:{10 if d>0 else -10}"]')
                for _ in range(abs(d)%10):await w.click(f'[data-a="clkstep:{1 if d>0 else -1}"]')
                await w.screenshot(path=O+'clk.png');await w.click('text=이 시각으로 맞추기');ok(await w.evaluate("loc().off[%d]===theCase().logs[%d].off"%(tr[2],tr[2])),'진짜 시각을 넣으면 시계 오차가 정확히 계산됨');ok(await W(h,"Object.keys(S.evt).length>=2"),'맞춘 시각이 공통 시각표에 모임')
                await h.click('nav >> text=수사판');await h.click('[data-a="cross:T2"]');x1=await h.evaluate('S.cross.T2');sh=await h.locator('.sh').count();await h.click('[data-a="cross:T2"]');ok(x1==1 and sh==0 and await h.evaluate('S.cross.T2')==0,'시각을 누르면 바로 의심 표시, 다시 누르면 해제')
                await h.click('[data-a="cell:2:1"]');await h.click('[data-a="mk:vid"]');await h.click('[data-a="mark:4"]');ok(await h.locator('.bd td .b5').count()==1,'영상 표시');await h.click('[data-a="cell:0:0"]');await h.click('[data-a="mk:say"]');await h.click('[data-a="mark:2"]');await h.click('[data-a="cell:0:0"]');await h.click('[data-a="mk:hand"]');await h.fill('#mmo','카드가 이상함');await ps[1].evaluate("op({t:'cross',k:'W0'})");await W(h,'S.cross.W0===1');ok(await h.input_value('#mmo')=='카드가 이상함','다른 사람이 조작해도 쓰던 메모가 유지됨');await h.click('[data-a="mark:3"]');ok(await W(ps[2],"Object.values(S.board).some(m=>m.n==='카드가 이상함'&&m.r===3)"),'장소와 메모가 함께 공유됨');await h.click('[data-a="cell:1:1"]');await h.fill('#mmo','나중에 확인');await h.click('text=장소 없이 메모만 저장');ok(await W(ps[2],"Object.values(S.board).some(m=>m.n==='나중에 확인'&&m.r===-1)"),'메모만 저장');ok(await W(ps[2],"document.querySelector&&Object.values(S.board).filter(m=>m.s===0&&m.p===0).map(m=>m.k).sort().join()==='hand,say'"),'기록과 진술을 따로 표시');ok(await h.locator('.bd td .b3').count()==1,'기록과 진술이 다르면 주황색');await h.screenshot(path=O+'say.png');await h.evaluate("op({t:'mark',l:Object.keys(S.board).map(id=>({id,r:null}))})")
                await ps[3].click('nav >> text=제출');b0=await h.evaluate('S.spent');await ps[3].click('text=본부에 힌트 요청 1/2');ok(await W(h,f"S.spent==={b0}+120000&&Object.values(S.hint).length===1"),'힌트 요청 −2분');ok(await ps[3].locator('.hn').count()==1,'힌트 표시');await h.evaluate("S.spent-=120000;push()")
                ok(await h.evaluate("(()=>{const o={cf:cfDef(),ref:22*6e4};return dueOf(300,o)===3e5&&dueOf(600,o)===6e5})()"),'기본 공개 시간 5분, 10분')
                await ps[1].click('[data-a="sheet:menu"]');await ps[1].click('text=설정 (소리, 화면)');await ps[1].evaluate("(()=>{const v=$('#vol');v.value=20;v.dispatchEvent(new Event('input',{bubbles:true}));v.dispatchEvent(new Event('change',{bubbles:true}))})()");await ps[1].click('[data-a="zoom:1.1"]');await ps[1].screenshot(path=O+'dev.png');ok(await ps[1].evaluate("LS.g('dev').vol===20&&DEVS.zoom===1.1"),'기기 설정 저장');await ps[1].click('[data-a="zoom:1"]');await ps[1].click('[data-a=close] >> text=닫기')
            if n==4:
                # 복원 비용은 모두의 시간에서
                q=None
                for p in ps:
                    if await p.locator('.rs:has-text("복원")').count():q=p;break
                await q.click('nav >> text=내 기록');await q.locator('.rs:has-text("복원")').first.click();r=await W(ps[3],"S.spent===60000",5000);ok(r,'복원하면 모두의 시간이 1분 줄어듦')
                await ps[2].click('[data-a=pause]');ok(await W(h,"S.pause===true"),'일시정지 공유');t1=await h.evaluate('remain()');await h.wait_for_timeout(1500);t2=await h.evaluate('remain()');ok(abs(t1-t2)<60,'멈춘 동안 시간 정지');await h.click('text=수사 계속하기');await W(ps[1],'!S.pause')
                await ps[1].reload();await ps[1].click('text=다시 들어가기');ok(await W(ps[1],"S&&S.phase==='play'&&NET.me===1"),'참가자 새로고침 후 같은 자리로 복귀')
                await h.reload();await h.click('text=이어서 하기');r=all([await W(p,"S&&S.phase==='play'&&!NET.down&&S.seats.every(s=>s.on)",40000) for p in ps]);ok(r,'방장 새로고침 후 전원 자동 복귀')
                await seal(ps,False);ok(await W(h,"S.phase==='verdict'"),'전원 봉인하면 채점');await h.wait_for_timeout(7600);await h.screenshot(path=O+'verdict.png')
                ok(await W(ps[2],"S.phase==='play'&&S.tries===1&&S.spent===240000"),'오답: 3분 감소, 기회 1번');ok(await ps[2].evaluate('Object.keys(S.ans).length')==0,'봉인 초기화');await ps[2].click('nav >> text=제출');ok(await ps[2].locator('text=지난번 답이 틀렸습니다').count()==1,'틀린 질문 안내')
            for p in ps:
                await p.evaluate(SOLVE,True);await p.click('nav >> text=내 기록')
                for x in await p.locator('text=모두 올리기').all():await x.click();await p.wait_for_timeout(150)
            await h.wait_for_timeout(500);await h.click('nav >> text=수사판');await h.wait_for_timeout(200);await h.screenshot(path=O+f'board{n}.png',full_page=True)
            fr=await h.evaluate("""(()=>{const c=theCase();let bad=0,n=0;for(const k in S.board){const m=S.board[k];n++;if(m.p>=0&&m.k==='cctv'&&c.loc[m.p][m.s]!==m.r)bad++}return[n,bad]})()""");ok(fr[0]>15 and fr[1]==0,f'{n}인: 수사판에 올린 기록 {fr[0]}건, 위치 정확')
            await ps[1].click('nav >> text=내 기록');await ps[1].screenshot(path=O+f'solved{n}.png',full_page=True)
            await seal(ps[:-1]);await ps[1].screenshot(path=O+f'ans{n}.png',full_page=True);await seal(ps[-1:])
            r=all([await W(p,"S.phase==='end'&&S.out==='win'") for p in ps]);ok(r,f'{n}인: 정답이면 전원 승리 화면');await ps[1].click('text=한꺼번에 보기');await ps[1].screenshot(path=O+f'end{n}.png',full_page=True);await ps[1].click('text=추리 화면 다시 보기');k=await ps[1].locator('.chips button').count();await ps[1].locator('.chips button').first.click();ok(k==n and await ps[1].evaluate("me()===0&&theCase().seats[0].logs.every(li=>theCase().logs[li].e.every(e=>e.type==='admin'||fix(li,e)===Math.floor(e.t)))"),f'{n}인: 결과 뒤 모두의 기록 다시 보기');await ps[1].screenshot(path=O+f'rev{n}.png',full_page=True);await ps[1].click('text=← 결과로')
            await h.click('text=다음 사건 준비하기');ok(await W(ps[1],"S.phase==='lobby'"),'다음 사건 대기실로');
            if n==3:
                # 사건 설정: 방장 변경이 모두에게 보이고 실제 규칙에 반영
                await h.click('text=사건 설정');await h.click('[data-a="cfg:tr:3"]');await h.click('[data-a="cfg:wr:1"]');await h.click('[data-a="cfg:rl:0"]');ok(await W(ps[1],"S.cf.tr===3&&S.cf.wr===1&&S.cf.rl===0"),'사건 설정이 모두에게 전달');await h.screenshot(path=O+'cfg.png');await h.click('[data-a=close] >> text=닫기')
                await ps[1].click('text=사건 설정 보기');ok(await ps[1].locator('.cf button:not([disabled])').count()==0,'참가자는 설정을 보기만');await ps[1].click('[data-a=close] >> text=닫기')
                await start(h,ps);ok(await ps[1].evaluate("S.tries===3&&docsOf(theCase(),NET.me).every(isIn)"),'자료 공개 처음부터, 기회 3번');await seal(ps,False);ok(await W(ps[1],"S.phase==='play'&&S.tries===2&&S.spent===60000",20000),'오답 벌점 1분 적용');await h.evaluate("op({t:'giveup'})");await W(h,"S.phase==='end'");await h.click('text=다음 사건 준비하기');await h.click('text=사건 설정');await h.click('text=모두 기본값으로');await h.click('[data-a=close] >> text=닫기');ok(await W(ps[1],"S.cf.tr===2&&S.cf.rl===1"),'기본값 복구')
                # 돌발 상황: 지키면 +1분, 어기면 없음 / 무한 수사 단계 변화
                ok(await h.evaluate('S.cf.et')==0,'공통 시각표는 기본으로 꺼짐');await h.evaluate("op({t:'set',diff:3});op({t:'set',al:5})");await start(h,ps);ok(await h.evaluate("S.lv===5&&S.tws.length===2"),'무한 수사: 단계와 돌발 상황 예약')
                await h.evaluate("S.tws[0].at=0");ok(await W(ps[1],"!!S.ix"),'돌발 상황이 모두에게 뜸');await ps[1].screenshot(path=O+'twist.png');await h.evaluate("S.ix.end=S.el");ok(await W(ps[1],"!S.ix&&S.spent===-60000"),'지키면 1분 보너스')
                await h.evaluate("S.tws[0].at=0");await W(ps[2],"!!S.ix");await ps[2].click('text=어겼어요');ok(await W(h,"!S.ix&&S.spent===-60000"),'어기면 보너스 없음')
                await seal(ps);ok(await W(h,"S.phase==='end'&&S.al===7&&S.st===1"),'S등급 해결 → 두 단계 상승');await h.click('text=다음 사건 준비하기');await W(ps[1],"S.phase==='lobby'")
                await start(h,ps);await h.evaluate("S.el=S.limit-S.spent-1500;RXAT=Date.now()");ok(await W(ps[2],"S.phase==='end'&&S.why==='time'&&S.al===6&&S.st===0"),'시간 초과면 패배, 한 단계 하강');await ps[1].click('text=추리 화면 다시 보기');ok(await ps[1].locator('text=← 결과로').count()==1 and await ps[1].locator('.chips').count()==0,'진상을 보기 전에는 내 화면만 다시 봄');await ps[1].click('text=← 결과로');await h.click('text=같은 사건에 한 번 더 도전');ok(await W(ps[1],"S.phase==='play'&&S.tries===1&&S.al===7&&remain()>590000&&!UI.rev"),'한 번 더 도전: 10분, 기회 1번, 단계 복구');await seal(ps);ok(await W(ps[1],"S.phase==='end'&&S.out==='win'&&rank()==='B'&&S.al===8"),'재도전 해결은 B등급')
            for p in ps:await p.context.close()
        p=await mk(b,'혼자');await p.screenshot(path=O+'home.png',full_page=True);await p.click('text=혼자 연습');await p.click('text=사건 열기');await p.click('text=준비 완료');await p.click('.chips >> text=3번');ok(await p.evaluate('me()')==2,'혼자 연습: 단말기 전환')
        await p.evaluate("theCase().seats.forEach((s,i)=>apply(i,{t:'ans',a:s.q.map(q=>answerOf(theCase(),q))}))");ok(await W(p,"S.phase==='end'&&S.out==='win'"),'혼자 연습: 해결');await p.click('text=나가기');ok(await p.locator('text=/수사 수첩|그림 설명서/').count()==0,'수사 수첩·설명서 버튼 없음')
        await b.close()
    print('\n실패',len(F),F);sys.exit(1 if F else 0)
asyncio.run(main())
