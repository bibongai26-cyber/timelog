/* 화면 */
const $=q=>document.querySelector(q),esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const UI={view:'home',tab:'log',sheet:null,L:null,Lk:'',seen:0,rep:0,busy:'',code:'',vid:0};
const SC=['var(--s0)','var(--s1)','var(--s2)','var(--s3)','var(--s4)'];
const me=()=>S.solo||UI.rev?UI.seat||0:NET.me;
const truth=li=>UI.rev&&UI.open&&!S.solo&&theCase().logs[li].seat!==NET.me; // 결과를 본 뒤에는 다른 사람의 기록을 정답이 적용된 상태로 보여 준다
const masked=e=>e.mask&&!S.res[e.id]&&!(UI.rev&&UI.open);
/* 내 기기에만 저장되는 메모: 시계 보정(off), 신원 연결(tag), 방 코드(rc), 본 자료(rd) */
function loc(){const k=S.code+'/'+S.seed+'/'+S.games;if(UI.Lk!==k){UI.Lk=k;const o=LS.g('memo',null);UI.L=o&&o.k===k?o:{k,off:{},tag:{},rc:{},rd:{},pick:{}}}return UI.L}
const saveL=()=>LS.s('memo',UI.L);
/* 소리 */
/* 기기 설정: 이 기기에만 저장된다. 첫 화면과 게임 메뉴가 같은 화면(devH)을 쓴다 */
const DEVS={vol:LS.g('snd',true)===false?0:70,vib:true,wake:true,zoom:1,...LS.g('dev',{})};LS.d('snd');
const saveD=()=>{LS.s('dev',DEVS);document.documentElement.style.setProperty('--z',DEVS.zoom)};saveD();
const buzz=p=>{try{DEVS.vib&&navigator.vibrate&&navigator.vibrate(p)}catch(_){}};
let AC=null;
function tone(f,d,ty='sine',v=.12,at=0){if(!DEVS.vol||!AC)return;v*=DEVS.vol/70;try{const t=AC.currentTime+at,o=AC.createOscillator(),g=AC.createGain();o.type=ty;o.frequency.setValueAtTime(f,t);g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(g).connect(AC.destination);o.start(t);o.stop(t+d)}catch(_){}}
const SFX={news(){[660,880,660,880].forEach((f,i)=>tone(f,.16,'triangle',.14,i*.15))},spend(){tone(180,.25,'sawtooth',.08);tone(120,.3,'square',.05,.1)},stamp(){tone(70,.3,'square',.25);tone(45,.4,'sine',.4)},tick(){tone(1200,.04,'square',.04)},beat(){tone(58,.16,'sine',.45);tone(50,.2,'sine',.35,.2)},win(){[523,659,784,1047].forEach((f,i)=>tone(f,.5,'triangle',.14,i*.14))},lose(){[330,277,220,165].forEach((f,i)=>tone(f,.6,'triangle',.14,i*.22))}};
addEventListener('pointerdown',()=>{try{AC=AC||new (window.AudioContext||window.webkitAudioContext)();if(AC.state==='suspended')AC.resume()}catch(_){}wake()},{passive:true});
function toast(t,ms=3200){const d=document.createElement('div');d.className='to';d.textContent=t;d.setAttribute('role','status');const b=$('#toast');b.append(d);while(b.children.length>3)b.firstChild.remove();setTimeout(()=>d.remove(),ms)}

/* ---- 상태가 바뀔 때 ---- */
let PV={};
function onState(tick){if(!S){render();return}
 const lf=S.feed&&S.feed.length?S.feed[S.feed.length-1]:null;
 if(S.phase==='play'&&lf&&PV.fid!==undefined&&lf.id>PV.fid){for(const f of S.feed)if(f.id>PV.fid){toast(`${f.seat<0?'':nameOf(f.seat)+': '}${f.txt}${f.min?` (${f.min>0?'+':'−'}${Math.abs(f.min)}분)`:''}`);}lf.min<0?SFX.spend():lf.min>0?SFX.win():0;const t=$('#tm');if(t){t.classList.remove('hit');void t.offsetWidth;t.classList.add('hit')}}
 if(PV.phase==='lobby'&&S.phase==='brief'){UI.tab='log';UI.sheet=null;UI.rep=0;UI.newd=undefined}
 if(PV.phase!==S.phase)UI.rev=false;
 if(PV.phase!=='verdict'&&S.phase==='verdict'){UI.sheet=null;verdictFx()}
 if(PV.phase==='verdict'&&S.phase==='play'){{const pk=loc().pick,c=theCase();if(S.cf.rv)c.seats.forEach((x,i)=>x.q.forEach((q,j)=>{if(pk[i]&&S.bad.includes(q))delete pk[i][j]}));else loc().pick={}}saveL();toast(`${S.bad.length?'틀린 질문: '+S.bad.map(q=>QS[q]).join(', ')+'.':'오답이 섞여 있습니다.'}${S.cf.wr?` 수사 시간 −${S.cf.wr}분.`:''} ${S.tries===1?'마지막 기회입니다!':`기회가 ${S.tries}번 남았습니다.`}`,5500)}
 if(PV.phase&&PV.phase!=='end'&&S.phase==='end'){UI.rep=0;S.out==='win'?SFX.win():SFX.lose()}
 if(S.ix&&!PV.ix){SFX.news();buzz([200,100,200]);}
 PV={ix:!!S.ix,phase:S.phase,fid:lf?lf.id:0};
 if(!tick)render()}
const nameOf=i=>S.solo?(i+1)+'번 단말기':(S.seats[i]||{name:'?'}).name;
function verdictFx(){for(let i=0;i<S.tot;i++)setTimeout(SFX.tick,1600+i*900);setTimeout(()=>{SFX.stamp();buzz(200)},3000+S.tot*900)}
LS.d('book'); // 예전 판의 수사 수첩 기록 정리
const caseNo=()=>`${S.lv}단계 · ${S.n}인 · 사건 #${S.seed}`;
const WIDE=matchMedia('(min-width:1000px)');WIDE.addEventListener('change',()=>{if(!UI.drag)render()});

/* ---- 그리기 ---- */
let LR='';
function render(){if(WIDE.matches&&UI.tab==='board')UI.tab='log';const a=$('#app'),y=scrollY,pl=$('#pL')?$('#pL').scrollTop:0,pr=$('#pR')?$('#pR').scrollTop:0,key=S?S.phase+UI.tab+UI.seat+!!UI.rev:UI.view;let h;
 if(!S)h={home:vHome,join:vJoin,how:vHow}[UI.view]();
 else if(S.phase==='lobby')h=vLobby();else if(S.phase==='brief')h=vBrief();else if(S.phase==='end'&&!UI.rev)h=vEnd();else h=vGame();
 a.innerHTML=h;const sp=$('.sh>div'),st=sp?sp.scrollTop:0,sk=JSON.stringify(UI.sheet),ae=document.activeElement,keep=ae&&(ae.id==='mmo'||ae.id==='sd')&&sk===UI.sk&&S&&(S.phase==='lobby'||S.phase==='play'&&!S.pause)&&!NET.down;if(!keep)$('#layer').innerHTML=vLayer();if(st&&sk===UI.sk&&$('.sh>div'))$('.sh>div').scrollTop=st;UI.sk=sk;scrollTo(0,key===LR?y:0);if($('#pL'))$('#pL').scrollTop=key===LR?pl:0;if($('#pR'))$('#pR').scrollTop=pr;LR=key;tickUI()}
function vHome(){const hs=LS.g('host',null),so=LS.g('solo',null),jn=LS.g('join',null),fresh=o=>o&&Date.now()-o.at<4*36e5&&(!o.S||o.S.v===VER);
 return`<div class="pg"><div class="clocks">${['CCTV','출입카드','휴대폰','손목시계'].map((t,i)=>`<div class="ck"><b data-ck="${[7,-11,18,-4][i]}">--:--</b><span>${t}</span></div>`).join('')}</div>
 <h1 class="ttl">타임로그<br>수사대</h1><p style="font-size:18px">같은 밤을 기록한 시계들이 모두 다른 시각을 가리킵니다. 말로 기록을 맞춰 범인을 찾으세요.</p>
 ${fresh(hs)?`<button class="btn pri" data-a="resHost">방 ${hs.S.code} 이어서 하기 (방장)</button>`:''}${fresh(so)?`<button class="btn" data-a="resSolo">혼자 하던 연습 이어서 하기</button>`:''}${fresh(jn)?`<button class="btn pri" data-a="resJoin">방 ${esc(jn.code)}에 다시 들어가기</button>`:''}
 <input class="inp" id="nm" maxlength="8" placeholder="내 이름" aria-label="내 이름" value="${esc(LS.g('name',''))}">
 <div class="row"><button class="btn pri" data-a="mkroom" ${UI.busy?'disabled':''}>방 만들기</button><button class="btn" data-a="view:join">방 들어가기</button></div>
 ${UI.busy?`<p class="dim">${esc(UI.busy)}</p>`:''}
 <p class="dim sml">3~5명이 한자리에 모여, 각자 휴대폰이나 태블릿 한 대씩 사용합니다. 인터넷 연결이 필요합니다.</p>
 <div class="row"><button class="btn sm" data-a="view:how">게임 방법</button><button class="btn sm" data-a="sheet:dev">설정</button><button class="btn sm" data-a="solo">혼자 연습</button></div></div>`}
function vJoin(){return`<div class="pg"><button class="btn sm" style="align-self:flex-start" data-a="view:home">← 처음으로</button><h2>방 번호 네 자리</h2>
 <input class="inp num" id="cd" inputmode="numeric" maxlength="4" placeholder="0000" aria-label="방 번호" style="font-size:44px;text-align:center;letter-spacing:.2em;padding-left:.35em" value="${esc(UI.code)}">
 <input class="inp" id="nm" maxlength="8" placeholder="내 이름" aria-label="내 이름" value="${esc(LS.g('name',''))}">
 <button class="btn pri" data-a="dojoin" ${UI.busy?'disabled':''}>들어가기</button>${UI.busy?`<p class="dim">${esc(UI.busy)}</p>`:''}</div>`}
const HOW=`<ol class="how"><li><b>각자 다른 기록을 봅니다.</b> 화면은 보여 주지 말고 말로만 설명하세요.</li>
<li><b>시계부터 맞춥니다.</b> 기록 장치의 시계는 대부분 틀렸습니다. 정전이나 벼락처럼 모두가 겪은 일이 실제로 몇 시였는지 알아내 ‘진짜 시각’에 넣으세요. 그 장치에만 생긴 일로는 맞출 수 없으니, 다른 기록에도 있는 일인지 꼭 물어보세요.</li>
<li><b>누구인지 물어봅니다.</b> 영상에는 옷차림만, 출입 기록에는 카드 번호만, 휴대폰 기록에는 별명만 나옵니다. 주인은 다른 사람의 자료에 있습니다. 알아냈으면 그 표시를 눌러 이름을 붙이세요.</li>
<li><b>수사판에 모읍니다.</b> 이름과 시계를 맞춘 기록은 📌 버튼으로 함께 보는 수사판에 올립니다.</li>
<li><b>각자 맡은 질문에 답합니다.</b> 모두 봉인하면 한꺼번에 채점합니다. 하나라도 틀리면 시간이 깎이고, 기회는 정해져 있습니다.</li></ol>`;
const RULES=`<div class="box"><h3>수사 원칙</h3><p><b style="color:var(--am)">몸 &gt; 물건 &gt; 말</b></p>
<p>영상에 찍힌 <b>몸</b>은 항상 진짜이고, 영상에는 그 방에 있던 사람이 모두 찍힙니다.</p><p>카드와 휴대폰은 <b>물건</b>입니다. 주인 없이 움직일 수 있습니다. 다른 기록과 어긋나지 않으면 믿어도 됩니다.</p><p><b>말</b>은 알리바이가 되지 않습니다. 범인 말고도 거짓말을 한 사람이 딱 한 명 있습니다.</p></div>
<div class="box"><h3>이 게임의 약속</h3><p>21:10부터 21:19까지를 ‘21:10대’라고 부릅니다. 사람은 10분 구간 동안 한 방에만 있습니다.</p><p>범인은 한 명입니다. 범행 시각에 다른 곳에 있었다고 확인되지 않는 단 한 사람입니다.</p><p>범인은 범행 전에 도구가 있던 방에 들렀고, 그 기록이 남아 있습니다.</p><p>범행 순간 현장에서 ‘쿵’ 소리가 났습니다. 그 무렵 시신이 발견된 방에서 소리가 없었다면, 시신이 옮겨진 것입니다.</p><p>시계의 오차는 그 장치 안에서 일정합니다. 단, ‘설정 변경’ 줄이 있으면 그 앞뒤가 다를 수 있습니다.</p></div>`;
function vHow(){return`<div class="pg"><button class="btn sm" style="align-self:flex-start" data-a="view:home">← 처음으로</button><h2>게임 방법</h2><div class="box">${HOW}</div>${RULES}</div>`}
const mins=ms=>Math.round(ms/6000)/10+'분';
function cfSum(n,lv){const ch=Object.keys(CFG).filter(k=>S.cf[k]!==CFG[k].d);return`제한 시간 ${S.tm===3?'없음':Math.round(baseMs(lv,n)*TM[S.tm]/60000)+'분'}${S.fixed?' · 사건 번호 '+S.seed:''}${ch.length?' · '+ch.map(k=>`${CFG[k].n.split(' (')[0]} ${CFG[k].o.find(o=>o[0]===S.cf[k])[1]}`).join(' · '):' · 나머지는 기본값'}`}
/* 사건 설정(방장이 바꾸고 모두가 볼 수 있음) */
function cfgH(){const h=isHost(),n=S.solo?4:S.seats.length,lv=lvNow(),b=baseMs(lv,n),o={cf:S.cf,ref:S.tm===3?b:b*TM[S.tm]},t=levelOf(lv).moves[1];
 const seg=(cur,a,act)=>`<div class="seg">${a.map(([v,d])=>`<button class="${cur===v?'on':''}" ${h?`data-a="${act}:${v}"`:'disabled'}>${d}</button>`).join('')}</div>`;
 const note={rl:S.cf.rl?`검시 보고 ② ${mins(dueOf(300,o))}, 추가 진술 ${mins(dueOf(600,o))}${t&&S.cf.lab?`, 감식반 소견 ${mins(dueOf(-1,o))}`:''} 뒤에 도착합니다.`:'모든 자료를 처음부터 봅니다.',et:'한 사람이 맞춘 시각을 모두가 골라 쓸 수 있습니다. 켜면 훨씬 쉬워집니다.',lab:'범인이 쓴 속임수의 종류를 후반에 알려 줍니다.',tw:S.solo?'혼자 연습에서는 나오지 않습니다.':'말하는 방법이 잠깐 바뀝니다. 지키면 1분을 더 받습니다.'+(lv<3&&S.cf.tw<3?' 2단계까지는 ‘많이’일 때만 나옵니다.':''),tr:'모두 봉인해서 채점할 때마다 한 번씩 씁니다.'};
 return`<h2>사건 설정</h2>${h?'':'<p class="dim">방장만 바꿀 수 있습니다.</p>'}<div class="cf"><h3>제한 시간</h3>${seg(S.tm,TMN.map((d,i)=>[i,d]),'set:tm')}<p class="sml dim">${S.tm===3?'시간이 줄지 않습니다. 천천히 배울 때 좋습니다.':Math.round(o.ref/60000)+'분 안에 해결해야 합니다.'}</p></div>
 ${Object.entries(CFG).map(([k,c])=>`<div class="cf"><h3>${c.n}</h3>${seg(S.cf[k],c.o,'cfg:'+k)}${note[k]?`<p class="sml dim">${note[k]}</p>`:''}</div>`).join('')}
 <div class="row"><span>사건 번호 <b class="num">${S.seed}</b></span>${h?`<button class="btn sm" style="flex:none" data-a="seed">직접 입력</button>`:''}</div>${h?`<button class="btn" data-a="cfreset">모두 기본값으로</button>`:''}`}
/* 기기 설정 */
function devH(){const fs=!!document.fullscreenElement,on=(k,t,d)=>`<div class="sw"><div><b>${t}</b><p class="sml dim">${d}</p></div><button role="switch" aria-checked="${k==='full'?fs:!!DEVS[k]}" aria-label="${t}" data-a="${k==='full'?'full':'dev:'+k}"><i></i></button></div>`;
 return`<h2>설정</h2><p class="dim sml">이 기기에만 적용됩니다.</p><div class="cf"><h3>소리 크기 <span class="num" id="vv">${DEVS.vol}</span></h3><div class="row"><button class="btn sm" style="flex:none" data-a="mute">${DEVS.vol?'🔊':'🔇'}</button><input type="range" id="vol" min="0" max="100" step="5" value="${DEVS.vol}" aria-label="소리 크기"></div></div>
 ${on('vib','진동','새 자료나 돌발 상황이 오면 울립니다.')}${on('full','전체 화면','주소창을 숨겨 화면을 넓게 씁니다.')}${on('wake','화면 켜 두기','게임하는 동안 화면이 꺼지지 않습니다.')}
 <div class="cf"><h3>글자 크기</h3><div class="seg">${[[1,'보통'],[1.1,'크게'],[1.2,'아주 크게']].map(([v,d])=>`<button class="${DEVS.zoom===v?'on':''}" data-a="zoom:${v}">${d}</button>`).join('')}</div></div>`}
function vLobby(){const h=isHost(),n=S.solo?4:S.seats.length,lv=lvNow(),L=levelOf(lv);
 const seg=(k,a)=>`<div class="seg">${a.map(([v,d])=>`<button class="${S[k]===v?'on':''}" ${h?`data-a="set:${k}:${+v}"`:'disabled'}>${d}</button>`).join('')}</div>`;
 return`<div class="pg wide"><div class="row"><button class="btn sm" style="flex:none" data-a="askleave">← 나가기</button><span class="dim sml" style="text-align:right">${S.solo?'혼자 연습 (네 단말기를 번갈아 봅니다)':h?'내가 방장':'방장이 시작하기를 기다리는 중'}</span></div>
 <div class="lob"><div class="col">${S.solo?'':`<div class="box" style="align-items:center"><span class="dim">방 번호</span><div class="code">${S.code}</div>${h?`<p class="sml dim" style="text-align:center">다른 기기에서 ‘방 들어가기’를 누르고 이 번호를 적으세요.</p>`:''}</div>
 <div class="box"><h3>수사관 ${n}명</h3><div>${S.seats.map((s,i)=>`<div class="seat"><span class="dot" style="background:${SC[i]}">${i+1}</span><b>${esc(s.name)}${i===NET.me?' (나)':''}</b><span class="dim sml">${s.on?(i?'':'방장'):'연결 끊김'}</span>${h&&i?`<button class="btn sm" data-a="kick:${i}" aria-label="${esc(s.name)} 내보내기">✕</button>`:''}</div>`).join('')}</div></div>`}</div>
 <div class="col"><div class="box"><h3>사건 난이도</h3>${seg('diff',[[3,'무한 수사'],[0,'쉬움'],[1,'보통'],[2,'어려움']])}
 ${S.diff===3?`<div class="lv"><b class="num">${S.al}</b><div>단계${S.st?` · ${S.st}건 연속 해결 중`:''}<p class="sml dim">해결하면 올라가고, 놓치면 한 단계 내려갑니다. 끝은 없습니다.</p></div>${h&&S.al>1?`<button class="btn sm" data-a="set:al:1">1단계로</button>`:''}</div>`:''}
 <p class="sml dim">용의자 ${L.np}명 · 범인의 속임수 ${L.moves[0]===L.moves[1]?L.moves[0]:L.moves[0]+'~'+L.moves[1]}개${L.tier===0?'':L.tier===1?' · 방 이름 일부가 암호':' · 방 이름이 모두 암호'}</p>
 <button class="btn" data-a="sheet:cfg">⚙️ 사건 설정${h?'':' 보기'}</button><p class="sml dim">${cfSum(n,lv)}</p></div>
 ${h?`<button class="btn pri" data-a="open" ${n<3||n>5?'disabled':''}>${n<3?`${3-n}명 더 필요합니다`:'사건 열기'}</button>`:''}</div></div></div>`}
function vBrief(){const c=theCase(),r=S.ready.includes(NET.me);return`<div class="pg wide"><p class="dim num">${esc(caseNo())}</p><h2 style="font-size:28px">${esc(c.title)}</h2><div class="lob"><div class="col">
 <div class="card" style="gap:12px;font-size:18px"><p>${esc(c.set.line)}</p><p>${esc(c.victim.title)} <b>${esc(c.victim.name)}</b> 씨가 <b>${esc(c.rooms[c.F].name)}</b>에서 숨진 채 발견됐습니다. 범행은 <b class="num">${hhmm(c.base)}</b>부터 <b class="num">${hhmm(c.base+89)}</b> 사이에 일어났습니다.</p><p>용의자는 ${c.P.length}명. 남은 것은 시각이 서로 어긋난 기록뿐입니다.</p></div>
 <div class="box"><h3>수사관 ${me()+1}번, 내가 볼 기록</h3><p>${(S.solo?c.logs:c.seats[NET.me].logs.map(i=>c.logs[i])).map(l=>l.title).join(', ')}</p><h3>내가 답할 질문</h3><p>${(S.solo?['K','T','W','L']:c.seats[NET.me].q).map(q=>QN[q]).join('<br>')}</p></div>
 <button class="btn pri" data-a="ready" ${r?'disabled':''}>${r?`다른 수사관을 기다리는 중 (${S.ready.length}/${S.n})`:'준비 완료'}</button>${isHost()&&r&&!S.solo?`<button class="btn" data-a="force">기다리지 않고 시작</button>`:''}</div><div class="col"><details class="box"><summary><b>처음이라면: 게임 방법</b></summary><div style="margin-top:12px">${HOW}</div></details>${RULES}
</div></div></div>`}
const QN={K:'범인은 누구인가?',T:'범행 시각은 언제인가?',W:'범행 도구는 무엇인가?',L:'범인 말고 거짓말한 사람은 누구인가?',Mo:'범인의 동기는 무엇인가?'};
const QS={K:'범인',T:'범행 시각',W:'범행 도구',L:'거짓말한 사람',Mo:'동기'};
const KI={cctv:'🎥',card:'💳',phone:'📱',watch:'⌚',hand:'✋',say:'💬',memo:'📝'},KN={memo:'메모',cctv:'영상',card:'출입카드',phone:'휴대폰',hand:'직접 적은 기록',say:'진술'};
const docsOf=(c,s)=>c.seats[s].docs.map(d=>({...d,due:dueOf(d.at,S)})).filter(d=>d.type!=='lab'||S.cf.lab);
const isIn=d=>S.phase==='end'||elapsed()>=d.due;
function vGame(){const c=theCase(),s=me(),nw=UI.rev?0:docsOf(c,s).filter(d=>isIn(d)&&!loc().rd[s+d.id]).length;
 const w=WIDE.matches,x=S.ix,tw=x&&TWISTS[x.t];
 return`<div class="gm"><header class="top"><div class="tb"><div id="tm" class="tm" role="timer">--:--</div><div class="me"><b>${esc(c.title)}</b><span style="color:${SC[s]}">${s+1}번</span> · ${S.lv}단계 · 기회 ${S.tries}번</div>
 ${UI.rev?`<button class="btn sm pri" data-a="revoff">← 결과로</button>`:`<button class="ib" data-a="pause" aria-label="일시정지">⏸</button><button class="ib" data-a="sheet:menu" aria-label="메뉴">☰</button>`}</div><div class="bar"><i id="tbar"></i></div>
 ${x?`<div class="tw"><span class="ti">${tw.i}</span><div><b>${tw.n}${tw.who?`: ${esc(nameOf(x.who))}`:''}</b><p>${tw.d}</p></div><b class="num" id="twt"></b><button class="btn sm" data-a="broke">어겼어요</button></div>`:''}
 ${S.solo||UI.rev&&UI.open?`<div class="chips" style="margin-top:8px">${range(S.n).map(i=>`<button class="${i===s?'on':''}" style="${i===s?'background:'+SC[i]:''}" data-a="solo-seat:${i}">${UI.rev&&!S.solo?esc(nameOf(i)):i+1+'번'}</button>`).join('')}</div>`:''}</header>
 <div class="split"><main class="main" id="pL">${{log:tLog,doc:tDoc,board:tBoard,ans:tAns}[UI.tab](c,s)}</main>${w?`<aside class="main" id="pR">${tBoard(c,s)}</aside>`:''}
 <nav class="nav">${[['log','🖥️','내 기록'],['doc','🗂️','자료'],['board','📌','수사판'],['ans','✉️','제출']].filter(t=>!w||t[0]!=='board').map(([k,i,t])=>`<button class="${UI.tab===k?'on':''}" data-a="tab:${k}"><span>${i}</span>${t}${k==='doc'&&nw&&UI.tab!=='doc'?`<em>${nw}</em>`:''}</button>`).join('')}</nav></div></div>`}

/* 기록 */
function off(li,e){const l=theCase().logs[li],a=loc().off,i=l.e.indexOf(e),ad=l.e.findIndex(x=>x.type==='admin'),k=li+(ad>=0&&i>ad?'b':'');if(truth(li))return ad>=0&&i>ad?l.off2:l.off;return a[k]!==undefined?a[k]:(a[li]||0)}
const fix=(li,e)=>e.shown-off(li,e);
const slotOf=(c,t)=>{const s=Math.floor((t-c.base)/10);return s>=0&&s<9?s:-1};
function roomName(c,li,e){const l=c.logs[li],k=l.kind==='phone'?'ap':l.kind==='card'&&e.type==='card'?'door':null;if(!k||!c.codes[k])return{n:c.rooms[e.r].name,r:e.r};const code=c.codes[k][e.r],g=truth(li)?e.r:loc().rc[code];return{code,n:g===undefined?code:c.rooms[g].name,r:g===undefined?-1:g}}
const tagOf=(li,k)=>{if(truth(li))return theCase().sus.findIndex(x=>lookKey(x)===k||x.card===k||x.nick===k);const v=loc().tag[li+':'+k];return v===undefined?-1:v};
const lookKey=x=>'l'+x.coat+'-'+x.hat+'-'+x.item;
const costT=m=>m?` −${m}분`:'';
const evText=(li,e)=>{const k=theCase().logs[li].kind;return e.type==='solo'?DATA.solo[k][e.x]:DATA.events[e.k][k]};
const segOf=k=>{const li=parseInt(k),l=theCase().logs[li],ad=l.e.findIndex(x=>x.type==='admin');return ad<0?l.e:String(k).endsWith('b')?l.e.slice(ad+1):l.e.slice(0,ad)};
const offOf=k=>loc().off[k]!==undefined?loc().off[k]:(loc().off[parseInt(k)]||0);
/* 시계 맞추기 상자: 공통 사건을 한곳에 모아, 화면을 오르내리지 않고 진짜 시각을 넣는다 */
function clockH(li,k){const l=theCase().logs[li],b=k!==String(li),ap=S.app[li],t=truth(li);
 if(l.ok)return`<div class="dial"><b style="color:var(--ok)">✅ 점검을 마친 정확한 시계</b><p class="sml dim">맞출 필요가 없습니다. 아래 시각을 다른 사람에게 알려 주세요.</p>${evRows(li,k,false)}${UI.rev||!S.cf.et?'':`<button class="btn sm" style="margin-top:8px" data-a="share:${k}">공통 시각표에 올리기</button>`}</div>`;
 const v=t?(b?l.off2:l.off):offOf(k);return`<div class="dial"><div class="dh"><div>${b?'변경 뒤 시계':'이 시계'}: <span class="v">${v?'실제보다 '+offTxt(v):'아직 맞추지 않음'}</span></div>${UI.rev?'':`<button class="lk" data-a="offs:${k}" aria-label="시계 오차 직접 조절">±</button>`}</div>${evRows(li,k,!UI.rev)}
 ${b||UI.rev?'':ap?`<p class="sml" style="color:var(--ok);margin-top:6px">감정 결과: ${offTxt(l.off)}${l.adm!==null?`, 설정 변경 뒤 ${offTxt(l.off2)}`:''}</p>`:`<button class="rs" style="margin-top:8px" data-a="clock:${li}">막혔을 때: 시계 감정 맡기기${costT(S.cf.cc)}</button>`}</div>`}
function evRows(li,k,btn){return segOf(k).filter(e=>e.type==='event'||e.type==='solo').map(e=>`<div class="er">${timeH(li,e)}<span class="ev">${evText(li,e)}</span>${btn?`<button class="btn sm" data-a="clk:${e.id}">진짜 시각</button>`:''}</div>`).join('')}
/* 공통 시각표: 누군가 맞춘 공통 사건의 진짜 시각 */
function evtList(){if(!S.cf.et)return[];const o={};for(const k in S.evt){const x=S.evt[k],q=x.k+x.t;(o[q]=o[q]||{k:x.k,t:x.t,by:[]}).by.push(x.by)}return Object.values(o).sort((a,b)=>a.t-b.t)}
const evtTxt=x=>`<b class="num">${hhmm(x.t)}</b> ${DATA.events[x.k].name} <small class="dim">${esc([...new Set(x.by)].map(nameOf).join(', '))}</small>`;
const shareSeg=k=>{if(!S.cf.et)return;const l=segOf(k).filter(e=>e.type==='event').map(e=>({k:e.k,t:e.shown-offOf(k)}));if(l.length)solop({t:'evt',src:String(k),l})};
function timeH(li,e){const o=off(li,e);return`<div class="tt" data-e="${e.id}">${hhmm(e.shown-o)}${o?`<small>${hhmm(e.shown)}</small>`:'<small class="n">기기 시각</small>'}</div>`}
function pinH(c,li,e){const l=c.logs[li],m=marksOf(c,li,e),on=Object.keys(S.board).some(k=>k.split('/')[0]===e.id);return`<button class="pin ${on?'on':''}" data-a="pin:${e.id}" ${m.l.length?'':'disabled'} aria-label="수사판에 올리기">📌</button>`}
function marksOf(c,li,e){const l=c.logs[li],s=slotOf(c,fix(li,e)),out=[];if(masked(e))return{l:out,s};if(e.type==='frame'){for(const p of e.who){const g=tagOf(li,lookKey(c.sus[p]));if(g>=0)out.push({id:e.id+'/'+p,s,p:g,r:e.r,k:'cctv'})}if(!e.who.length||out.length===e.who.length)out.push({id:e.id+'/f',s,p:-1,r:e.r,k:'cctv'})}
 else if(e.type==='card'||e.type==='phone'){const x=c.sus[e.p],g=tagOf(li,l.kind==='card'?x.card:x.nick),r=roomName(c,li,e).r;if(g>=0&&r>=0)out.push({id:e.id+'/0',s,p:g,r,k:l.kind})}return{l:out,s}}
function tLog(c,s){return c.seats[s].logs.map(li=>{const l=c.logs[li],ad=l.e.findIndex(e=>e.type==='admin');
 const A=ad<0?l.e:l.e.slice(0,ad),B=ad<0?[]:l.e.slice(ad+1);const list=es=>l.kind==='cctv'?frames(c,li,es):`<div class="box" style="padding:4px 14px;gap:0">${es.map(e=>line(c,li,e)).join('')}</div>`;
 return`<section style="display:flex;flex-direction:column;gap:12px"><div class="lh"><h2>${KI[l.kind]} ${l.title}</h2>${l.kind==='watch'?'':`<button class="btn sm" data-a="pinall:${li}">📌 모두 올리기</button>`}</div>
 ${l.kind==='cctv'?`<p class="sml dim">카메라가 있는 방: ${l.rooms.map(r=>c.rooms[r].name).join(', ')}. 사람을 누르면 이름을 붙일 수 있습니다.</p>`:l.kind==='watch'?`<p class="sml dim">${esc(c.victim.name)} 씨가 차고 있던 시계의 기록입니다.</p>`:`<p class="sml dim">${l.kind==='card'?'카드 번호':'별명'}${c.codes[l.kind==='card'?'door':'ap']?(l.kind==='card'?'나 방 암호를':'이나 방 암호를'):(l.kind==='card'?'를':'을')} 누르면 알아낸 이름을 붙일 수 있습니다.</p>`}
 ${clockH(li,String(li))}${list(A)}${ad<0?'':`<div class="adm"><p><b class="num">${hhmm(l.e[ad].shown)}</b> ⚙️ 관리자 설정 변경됨</p><p class="sml dim" style="margin-bottom:8px">무엇을 바꿨는지는 남아 있지 않습니다. 이 뒤의 시계는 따로 확인하세요.</p>${clockH(li,li+'b')}</div>${list(B)}`}</section>`}).join('<hr style="border:0;border-top:1px solid var(--ln);width:100%">')}
function line(c,li,e){const l=c.logs[li],mk=masked(e);let t='',a='';
 if(e.type==='event'||e.type==='solo')t=`<span class="ev">${evText(li,e)}</span>`;
 else if(e.type==='noise')t=`🔊 ${c.rooms[e.r].name}에서 ‘쿵’ 하는 큰 소리`;
 else if(e.type==='pulse')t=`심장 박동 <b class="num">${e.bpm}</b>`;
 else if(e.type==='wear')t='착용 상태 변경 감지';
 else if(e.type==='none')t='<b style="color:#ff9b87">심장 박동 측정 실패: 반응 없음</b>';
 else if(e.type==='msg')t=`<small class="dim">피해자가 받은 메시지 · 보낸 사람 <b>${esc(c.sus[e.p].nick)}</b></small><br>“${e.text}”`;
 else{const x=c.sus[e.p],k=l.kind==='card'?x.card:x.nick,g=tagOf(li,k),rn=roomName(c,li,e);
  const who=mk?'<span class="noise" aria-label="손상됨">손상</span>':`<button class="tag ${g>=0?'k':''}" data-a="tag:${li}:${esc(k)}">${l.kind==='card'?'카드 ':''}${esc(k)}${g>=0?' · '+c.sus[g].name:''}</button>`;
  t=`${who} <span>→</span> ${rn.code?`<button class="tag ${rn.r>=0?'k':''}" data-a="rcode:${rn.code}">${rn.r>=0?rn.code+' · '+rn.n:rn.code}</button>`:`<b>${c.rooms[e.r].icon} ${rn.n}</b>`}`;
  a=mk?`<button class="rs" data-a="restore:${e.id}">복원${costT(S.cf.rc)}</button>`:pinH(c,li,e)}
 return`<div class="en">${timeH(li,e)}<div>${t}</div>${a||'<span></span>'}</div>`}
function frames(c,li,es){return`<div class="frs">${es.map(e=>{
 if(e.type==='event'||e.type==='solo')return`<div class="fr"><div class="fh">${timeH(li,e)}<div class="ev">${evText(li,e)}</div></div></div>`;
 if(e.type==='nosig')return`<div class="fr"><div class="fh">${timeH(li,e)}<div><b>${c.rooms[e.r].name}</b> 카메라 신호 없음</div></div></div>`;
 const mk=masked(e);return`<div class="fr"><div class="fh">${timeH(li,e)}<div><b>${c.rooms[e.r].icon} ${c.rooms[e.r].name}</b></div>${mk?`<button class="rs" data-a="restore:${e.id}">복원${costT(S.cf.rc)}</button>`:pinH(c,li,e)}</div>${scene(c,li,e,mk)}</div>`}).join('')}</div>`}

/* CCTV 그림 */
function scene(c,li,e,mk){const W=360,H=170,hue=(e.r*47+c.seed*13)%360;let g='';
 if(mk){for(let i=0;i<34;i++)g+=`<rect x="${(i*97)%360-20}" y="${i*5}" width="${60+(i*53)%240}" height="${2+(i%3)}" fill="hsl(200 8% ${18+(i*31)%46}%)"/>`;return`<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="손상된 영상"><rect width="${W}" height="${H}" fill="#1b2327"/>${g}<text x="180" y="94" text-anchor="middle" font-size="19" font-weight="800" fill="#fff" stroke="#111" stroke-width="5" paint-order="stroke">영상 손상</text></svg>`}
 g=`<rect width="${W}" height="${H}" fill="hsl(${hue} 14% 24%)"/><rect y="122" width="${W}" height="48" fill="hsl(${hue} 14% 16%)"/><rect x="22" y="20" width="52" height="50" fill="hsl(${hue} 24% 32%)" stroke="hsl(${hue} 14% 40%)" stroke-width="3"/><rect x="292" y="34" width="46" height="88" fill="hsl(${hue} 20% 18%)" stroke="hsl(${hue} 14% 36%)" stroke-width="3"/><text x="100" y="58" font-size="30" text-anchor="middle" opacity=".55">${c.rooms[e.r].icon}</text>`;
 const all=[...e.who];if(e.v===1)all.push(-1);const n=all.length,gap=Math.min(74,320/Math.max(n,1));
 if(e.v===2)g+=`<g transform="translate(180 148)"><ellipse rx="62" ry="13" fill="#0007"/><rect x="-46" y="-17" width="66" height="20" rx="9" fill="#77818a"/><circle cx="32" cy="-9" r="10" fill="#d9b08c"/><text y="-28" text-anchor="middle" font-size="14" font-weight="800" fill="#ffb3a6">쓰러진 피해자</text></g>`;
 all.forEach((p,i)=>{const x=180+(i-(n-1)/2)*gap;if(p<0)g+=`<g transform="translate(${x} 150)">${fig({coat:-1})}<text y="17" text-anchor="middle" font-size="17" font-weight="800" fill="#fff">피해자</text></g>`;else{const s=c.sus[p],t=tagOf(li,lookKey(s));g+=`<g class="fg" transform="translate(${x} 150)" data-a="tag:${li}:${lookKey(s)}" role="button" tabindex="0" aria-label="${c.look(s)}"><rect x="${-gap/2}" y="-122" width="${gap}" height="142" fill="transparent"/>${fig(s)}<text y="17" text-anchor="middle" font-size="17" font-weight="800" fill="${t>=0?'#9fe6b8':'#ffd98a'}">${t>=0?c.sus[t].name:'누구?'}</text></g>`}});
 if(!n&&e.v!==2)g+=`<text x="180" y="112" text-anchor="middle" font-size="16" font-weight="700" fill="#dfe7e6">아무도 없음</text>`;
 for(let y=0;y<H;y+=4)g+=`<rect y="${y}" width="${W}" height="1" fill="#0003" pointer-events="none"/>`;
 return`<svg viewBox="0 0 ${W} ${H}">${g}</svg>`}
function fig(s){const co=s.coat<0?'#77818a':DATA.coats[s.coat][1],h=DATA.hats[s.hat],it=DATA.items[s.item];let g=`<ellipse cy="0" rx="20" ry="4" fill="#0006"/><rect x="-10" y="-26" width="8" height="26" fill="#20262b"/><rect x="2" y="-26" width="8" height="26" fill="#20262b"/><path d="M-17 -20 L-13 -62 Q0 -72 13 -62 L17 -20 Z" fill="${co}" stroke="#0007"/><path d="M0 -66V-20" stroke="#0005" stroke-width="1.5"/>`;
 if(h==='긴 머리')g+=`<path d="M-14 -84 Q0 -104 14 -84 L15 -56 L-15 -56 Z" fill="#3a2418"/>`;
 g+=`<path d="M-13 -58 L-21 -34 M13 -58 L21 -34" stroke="${co}" stroke-width="8" stroke-linecap="round"/><circle cx="-21" cy="-32" r="4" fill="#e2b690"/><circle cx="21" cy="-32" r="4" fill="#e2b690"/><circle cy="-79" r="12" fill="#e2b690"/>`;
 g+={'중절모':'<ellipse cy="-87" rx="20" ry="4" fill="#4b3a2c"/><path d="M-11 -88V-101Q0 -106 11 -101V-88Z" fill="#4b3a2c"/><rect x="-11" y="-92" width="22" height="4" fill="#caa24a"/>','비니':'<path d="M-13 -82Q-13 -98 0 -98T13 -82Z" fill="#b8477a"/><rect x="-14" y="-85" width="28" height="6" rx="3" fill="#d873a0"/><circle cy="-101" r="5" fill="#f3e3ea"/>','야구모자':'<path d="M-13 -83Q-13 -97 0 -97T13 -83Z" fill="#23507e"/><path d="M8 -84H27Q26 -79 10 -80Z" fill="#173a5e"/>','베레모':'<ellipse cx="-4" cy="-91" rx="18" ry="8" fill="#7a2233"/><circle cx="-4" cy="-100" r="2.5" fill="#7a2233"/>','맨머리':'<path d="M-6 -88Q0 -91 5 -88" stroke="#fff9" stroke-width="2" fill="none"/>','긴 머리':'<path d="M-13 -78Q-12 -93 0 -93T13 -78Q6 -87 -13 -78Z" fill="#3a2418"/>'}[h]||'<path d="M-12 -82Q-10 -94 0 -93T12 -82Q0 -88 -12 -82Z" fill="#8a8a8a"/>';
 g+=`<circle cx="-4" cy="-78" r="1.5" fill="#222"/><circle cx="4" cy="-78" r="1.5" fill="#222"/>`;
 g+={'우산':'<path d="M24 -44V-3" stroke="#ddd" stroke-width="2"/><path d="M19 -34L24 -4L29 -34Z" fill="#26a3a0"/>','서류가방':'<rect x="13" y="-30" width="21" height="16" rx="2" fill="#7a4a22" stroke="#d9a35a"/><path d="M19 -30V-34H28V-30" stroke="#d9a35a" fill="none" stroke-width="2"/>','지팡이':'<path d="M23 0V-36Q23 -43 29 -42" stroke="#d6a767" stroke-width="3.5" fill="none" stroke-linecap="round"/>','꽃다발':'<path d="M22 -20L14 -38H30Z" fill="#7db36b"/><circle cx="16" cy="-41" r="5" fill="#f2a0b8"/><circle cx="23" cy="-45" r="5" fill="#fff"/><circle cx="29" cy="-40" r="5" fill="#f7cf5a"/>','카메라':'<rect x="-11" y="-52" width="22" height="14" rx="3" fill="#15181b" stroke="#999"/><circle cy="-45" r="4.5" fill="#5e8fb0" stroke="#ccc"/><path d="M-10 -52L-7 -65M10 -52L7 -65" stroke="#15181b" stroke-width="2"/>'}[it]||'';return g}

/* 자료 */
function slotTxt(c,s){return hhmm(c.base+s*10)+'대'}
function docH(c,d){const n=p=>c.sus[p].name;let h='',b='';switch(d.type){
 case'ref':h='표준 시각 자료 (정확함)';b=`<p class="big"><span class="num">${hhmm(d.t)}</span> ${DATA.events[d.k].ref}</p><p class="sml">모든 시계를 맞추는 기준입니다. 다른 수사관의 기록에 같은 일이 있는지 물어보세요.</p>${UI.rev||!S.cf.et?'':'<button class="pb" data-a="shref">공통 시각표에 올리기</button>'}`;break;
 case'store':h='도구가 원래 있던 곳 (범행 전)';b=`<table><tr><td>도구</td><td>원래 있던 방</td><td>상처에 남는 흔적</td></tr>${d.list.map(i=>{const w=c.weapons[i];return`<tr><td>${w.i} ${w.name}</td><td>${c.rooms[w.room].name}</td><td>${DATA.residues[w.r]}</td></tr>`}).join('')}</table><p class="sml">범인은 <b>범행 전에</b> 이 방에 들러 도구를 가져갔습니다. 흔적은 검시 보고 ②와 맞춰 보세요.</p>`;break;
 case'autopsy':h=d.part?'검시 보고 ②':'검시 보고 ①';b=`<p class="big">${d.part?`상처에서 ${josa(DATA.residues[c.residue],'이','가')} 나왔습니다.`:DATA.wounds[c.wound]+'가 있습니다.'}</p>`;break;
 case'codes':h=d.k==='ap'?'무선 접속 지점(AP) 위치표':'출입 단말기 위치표';b=`<table>${d.rooms.map(r=>`<tr><td class="num">${c.codes[d.k][r]}</td><td>${c.rooms[r].icon} ${c.rooms[r].name}</td></tr>`).join('')}</table>`;break;
 case'say':{const t=d.evk?DATA.events[d.evk].said:hhmm(c.base+d.s*10)+'에서 '+hhmm(c.base+d.s*10+9)+' 사이에';const r=c.rooms[d.r].name;h=n(d.p)+'의 진술';b=`<p class="big">“${t} 저는 ${d.w>=0?`${josa(n(d.w),'과','와')} 같이 `:''}${r}에 있었어요.”</p>${UI.rev?'':`<button class="pb" data-a="pinsay:${d.id}">📌 수사판에 진술로 올리기</button>`}`}break;
 case'motive':h='피해자의 비밀 수첩';b=`<table>${d.list.map(p=>`<tr><td>${d.k==='look'?c.look(c.sus[p]):d.k==='card'?'카드 '+c.sus[p].card:esc(c.sus[p].nick)}</td><td>${c.motives[p]}</td></tr>`).join('')}</table>`;break;
 case'lab':h='감식반 긴급 소견';b=`<p class="big">${d.tricks[0]==='A'?'조작된 기록은 없습니다. 범행 시각에 행방이 빈 사람을 찾으세요.':d.tricks.map(t=>({B:'누군가의 출입카드가 주인 없이 움직였습니다.',C:'누군가의 휴대폰이 주인과 떨어져 있었습니다.',D:'도둑맞은 출입카드가 있습니다.',H:'도둑맞은 휴대폰이 있습니다.',E:'스마트워치의 심장 박동을 그대로 믿지 마세요.',F:'시신이 발견된 방은 범행 현장이 아닙니다.',G:'기록 장치 하나의 시계가 도중에 바뀌었습니다.'}[t])).join('<br>')}</p>`}
 return`<div class="card ${UI.fresh&&UI.fresh.has(d.id)?'new':''}"><h3>${h}</h3>${b}</div>`}
function tDoc(c,s){const ds=docsOf(c,s),inn=ds.filter(isIn),wait=ds.filter(d=>!isIn(d)),L=loc();UI.fresh=new Set(inn.filter(d=>!L.rd[s+d.id]&&d.due>0).map(d=>d.id));if(UI.fresh.size)UI.fkeep=UI.fresh;inn.forEach(d=>L.rd[s+d.id]=1);saveL();
 const ids=inn.filter(d=>d.type==='id'),o=inn.filter(d=>d.type!=='id').sort((a,b)=>(b.type==='ref')-(a.type==='ref')||b.due-a.due);
 return`<h2>나만 가진 자료</h2><div class="dl">${o.map(d=>docH(c,d)).join('')}${ids.length?`<div class="card"><h3>신원 자료</h3><table>${ids.map(d=>`<tr><td>${c.sus[d.p].name}</td><td>${d.k==='card'?'카드 '+d.val:d.k==='nick'?'별명 '+esc(d.val):d.val}</td></tr>`).join('')}</table></div>`:''}${wait.map(d=>`<div class="lock">📨 ${{say:'추가 진술',autopsy:'검시 보고 ②',lab:'감식반 긴급 소견'}[d.type]||'자료'}이 오는 중. 시작 ${Math.round(d.due/6000)/10}분 뒤 도착</div>`).join('')}</div>${pub(c)}`}
function pub(c){return`<h2>모두가 아는 정보</h2><div class="box"><p>${esc(c.victim.title)} <b>${esc(c.victim.name)}</b> 씨가 <b>${c.rooms[c.F].name}</b>에서 발견됐습니다. 범행 가능 시간은 <span class="num">${hhmm(c.base)}~${hhmm(c.base+89)}</span>입니다.</p><h3>용의자</h3><div class="sus">${c.sus.map(x=>`<div>${x.name}<small>${x.job}</small></div>`).join('')}</div><h3>장소</h3><p>${c.rooms.map(r=>r.icon+' '+r.name).join(' · ')}</p><h3>도구 후보</h3><p>${c.weapons.map(w=>w.i+' '+w.name).join(' · ')}</p></div>`}

/* 수사판 */
function tBoard(c,s){const cell={};for(const k in S.board){const m=S.board[k];if(m.p>=0&&m.s>=0)(cell[m.s+'-'+m.p]=cell[m.s+'-'+m.p]||[]).push(m)}
 const notes=Object.values(S.board).filter(m=>m.n&&m.p>=0&&m.s>=0).sort((a,b)=>a.s-b.s||a.p-b.p);
 return`<div class="lh"><h2>수사판</h2><span class="dim sml">모두 함께 봅니다</span></div><table class="bd"><tr><th></th>${c.sus.map((x,p)=>`<th><button class="${['','x1','x2'][S.cross['K'+p]||0]}" data-a="cross:K${p}">${x.name}</button></th>`).join('')}</tr>
 ${range(9).map(t=>`<tr><th><button class="num ${S.cross['T'+t]===1?'t1':S.cross['T'+t]?'x2':''}" data-a="slot:${t}">${hhmm(c.base+t*10)}</button></th>${c.P.map(p=>{const ma=cell[t+'-'+p]||[],m=ma.filter(x=>x.r>=0),nt=ma.filter(x=>x.n);const sy=[...new Set(m.filter(x=>x.k==='say').map(x=>x.r))],re=[...new Set(m.filter(x=>x.k!=='say').map(x=>x.r))],rm=r=>`<i>${c.rooms[r].icon}</i>${c.rooms[r].name}`,df=re.length===1&&sy.some(r=>r!==re[0])||!re.length&&sy.length>1;return`<td><button class="${re.length>1?'b2':df?'b3':re.length?'b1':sy.length?'b4':''}" data-a="cell:${t}:${p}" aria-label="${c.sus[p].name} ${slotTxt(c,t)}">${re.length>1?'<i>⚠️</i>어긋남':df?`<i>💬⚠️</i>${re.length?c.rooms[re[0]].name:'진술 다름'}`:re.length?rm(re[0]):sy.length?`<i>💬</i>${c.rooms[sy[0]].name}`:nt.length?`<span class="nx">${esc(nt[0].n)}</span>`:''}${nt.length?'<em>📝</em>':''}</button></td>`}).join('')}</tr>`).join('')}</table>
 <p class="sml dim">이름을 누르면 의심(빨강), 제외(흐림)로 바뀝니다. 시각을 누르면 그 시각의 영상 기록을 모아 봅니다. </p><div class="lg"><span><i class="b1"></i>기록</span><span><i class="b4"></i>진술만 있음</span><span><i class="b2"></i>기록끼리 어긋남</span><span><i class="b3"></i>기록과 진술이 다름</span></div>${evtList().length?`<h3>공통 시각표</h3><div class="box" style="gap:4px">${evtList().map(x=>`<p>${evtTxt(x)}</p>`).join('')}</div>`:''}
 ${notes.length?`<h3>메모</h3><div class="box" style="gap:6px">${notes.map(m=>`<p><b class="num">${hhmm(c.base+m.s*10)}</b> <b>${c.sus[m.p].name}</b>${m.r>=0?' '+c.rooms[m.r].name:''}: ${esc(m.n)} <small class="dim">${esc(nameOf(m.by))}</small></p>`).join('')}</div>`:''}<h3>도구 표시</h3><div class="gr">${c.weapons.map((w,i)=>`<button style="${['','background:#54271f','opacity:.35;text-decoration:line-through'][S.cross['W'+i]||0]}" data-a="cross:W${i}">${w.i} ${w.name}</button>`).join('')}</div>`}

/* 제출 */
function opts(c,q){return q==='K'||q==='L'?c.sus.map((x,i)=>[i,x.name]):q==='T'?range(9).map(i=>[i,slotTxt(c,i)]):q==='W'?c.weapons.map((w,i)=>[i,w.i+' '+w.name]):c.motives.map((m,i)=>[i,m]).sort((a,b)=>a[1]<b[1]?-1:1)}
function tAns(c,s){const q=c.seats[s].q,L=loc(),pk=UI.rev?S.ans[s]||{}:L.pick[s]=L.pick[s]||{},sealed=UI.rev||!!S.ans[s];
 return`<h2>내가 맡은 질문</h2>${q.map((k,j)=>`<div class="box"><h3 style="font-size:19px">${QN[k]}</h3><div class="gr">${opts(c,k).map(([i,t])=>`<button class="${pk[j]===i?'on':''}" ${sealed?'disabled':''} data-a="pick:${j}:${i}">${t}</button>`).join('')}</div>${UI.rev&&UI.open?`<p style="color:var(--ok);font-weight:700">정답: ${opts(c,k).find(o=>o[0]===answerOf(c,k))[1]}</p>`:''}${S.bad.includes(k)&&!UI.rev?'<p style="color:#ffb3a6;font-weight:700">지난번 답이 틀렸습니다.</p>':''}${range(S.hint[k]||0).map(i=>`<p class="hn">💡 ${esc(hintOf(c,k,i+1))}</p>`).join('')}${(S.hint[k]||0)<2&&!UI.rev?`<button class="rs" data-a="hint:${k}">본부에 힌트 요청 ${(S.hint[k]||0)+1}/2${costT(S.cf.hc)}</button>`:''}</div>`).join('')}
 ${UI.rev?'':sealed?`<button class="btn" data-a="unseal">봉인 풀고 고치기</button>`:`<button class="btn red" data-a="seal" ${q.every((_,j)=>typeof pk[j]==='number')?'':'disabled'}>답을 봉인하기</button>`}
 <div class="box"><h3>봉인 현황 ${Object.keys(S.ans).length}/${S.n}</h3><div>${range(S.n).map(i=>`<div class="seat"><span class="dot" style="background:${SC[i]}">${i+1}</span><b>${esc(nameOf(i))}<small class="dim" style="display:block;font-weight:500">${c.seats[i].q.map(k=>QN[k]).join(' ')}</small></b><span>${S.ans[i]?'✉️ 봉인':'고민 중'}</span></div>`).join('')}</div><p class="sml dim">모두 봉인하면 바로 채점합니다. 틀리면 ${S.cf.rv?'어느 질문이 틀렸는지':'몇 개가 맞았는지만'} 알려 줍니다.</p></div>`}

/* 겹쳐 뜨는 화면 */
function vLayer(){if(!S)return UI.sheet==='dev'?`<div class="sh" data-a="close"><div role="dialog" data-a="noop">${devH()}<button class="btn" data-a="close">닫기</button></div></div>`:'';
 if(S.phase==='verdict')return`<div class="full"><h2>봉투를 엽니다</h2><div class="env">${range(S.tot).map(i=>`<div style="animation-delay:${1.6+i*.9}s">${S.out==='win'?'✔':'?'}</div>`).join('')}</div><div class="stamp" style="color:${S.out==='win'?'var(--ok)':'var(--red)'};animation-delay:${2.9+S.tot*.9}s">${S.out==='win'?'사건 해결':`${S.tot}개 중 ${S.ok}개 정답`}</div></div>`;
 let h='';
 if(NET.down)h+=`<div class="full" style="z-index:30"><h2>방장과 연결이 끊겼습니다</h2><p>자동으로 다시 연결하는 중입니다. 방장 기기의 화면이 켜져 있는지 확인하세요.</p><button class="btn sm" data-a="askleave">방에서 나가기</button></div>`;
 else if(S.phase==='play'&&S.pause)h+=`<div class="full"><h2>잠시 멈춤</h2><p>${esc(nameOf(S.pby))} 수사관이 시간을 멈췄습니다.</p><button class="btn pri sm" data-a="pause">수사 계속하기</button></div>`;
 const f=UI.sheet;if(!f)return h;const c=S.phase!=='lobby'?theCase():null;let b='';
 if(f==='menu')b=`<h2>메뉴</h2><button class="btn" data-a="sheet:rules">수사 원칙 다시 보기</button><button class="btn" data-a="sheet:dev">설정 (소리, 화면)</button>${isHost()?`<button class="btn" data-a="sheet:give">수사 포기하고 진상 보기</button>`:''}<button class="btn" data-a="sheet:leave">방에서 나가기</button>`;
 else if(f==='dev')b=devH();
 else if(f==='cfg')b=cfgH();
 else if(f==='rules')b=`<h2>수사 원칙</h2>${RULES}<div class="box">${HOW}</div>`;
 else if(f==='give')b=`<h2>수사를 포기할까요?</h2><p>모두에게 진상이 공개되고 미해결로 남습니다.</p><button class="btn red" data-a="giveup">포기하고 진상 보기</button>`;
 else if(f==='leave')b=`<h2>방에서 나갈까요?</h2><p>${NET.mode==='host'?'방장이 나가면 모두의 수사가 끝납니다.':'수사 중에 나가면 남은 사람들이 내 기록을 볼 수 없습니다.'}</p><button class="btn red" data-a="leave">나가기</button>`;
 else if(f==='seed')b=`<h2>사건 번호 입력</h2><p class="dim">번호, 단계, 인원이 모두 같으면 언제나 같은 사건입니다.</p><input class="inp num" id="sd" inputmode="numeric" maxlength="6" aria-label="사건 번호" placeholder="1~999999"><button class="btn pri" data-a="seedok">이 사건으로 정하기</button><button class="btn" data-a="sheet:cfg">사건 설정으로 돌아가기</button>`;
 else if(f.t==='tag'){const cur=tagOf(f.li,f.k),l=c.logs[f.li],x=c.sus.find(x=>lookKey(x)===f.k);b=`<h2>${l.kind==='cctv'?'이 사람은 누구일까요?':(l.kind==='card'?'카드 ':'')+esc(f.k)+'의 주인은?'}</h2>${x&&l.kind==='cctv'?`<div class="row" style="background:#2b3940;border-radius:12px"><svg viewBox="-50 -112 100 118" style="height:170px">${fig(x)}</svg><p style="flex:2;font-size:18px;font-weight:700">${c.look(x)}</p></div>`:''}<p class="dim">다른 수사관에게 물어보세요.</p><div class="gr">${c.sus.map((y,i)=>`<button class="${cur===i?'on':''}" data-a="settag:${i}">${y.name}</button>`).join('')}</div>${cur>=0?`<button class="btn" data-a="settag:-1">이름 지우기</button>`:''}`}
 else if(f.t==='rcode'){const cur=loc().rc[f.k];b=`<h2>${f.k}는 어느 방일까요?</h2><p class="dim">다른 수사관이 위치표를 가지고 있습니다.</p><div class="gr">${c.rooms.map((r,i)=>`<button class="${cur===i?'on':''}" data-a="setrc:${i}">${r.icon} ${r.name}</button>`).join('')}</div>`}
 else if(f.t==='cell'){const ms=Object.entries(S.board).filter(([,m])=>m.s===f.s&&m.p===f.p);b=`<h2>${c.sus[f.p].name}, ${slotTxt(c,f.s)}</h2>${ms.map(([k,m])=>`<div class="seat"><span class="dot" style="background:${SC[m.by]}">${m.by+1}</span><b>${KI[m.k]} ${m.r>=0?c.rooms[m.r].name:esc(m.n)}<small class="dim" style="display:block;font-weight:500">${KN[m.k]}${m.r>=0&&m.n?' · 📝 '+esc(m.n):''}</small></b><button class="btn sm" data-a="unmark:${k}">지우기</button></div>`).join('')||'<p class="dim">아직 올라온 기록이 없습니다.</p>'}<h3>직접 적기</h3><div class="seg"><button class="${UI.mk!=='say'?'on':''}" data-a="mk:hand">✋ 기록</button><button class="${UI.mk==='say'?'on':''}" data-a="mk:say">💬 진술</button></div><p class="sml dim">${UI.mk==='say'?'본인이나 다른 사람이 말한 장소입니다.':'영상, 카드, 휴대폰에서 확인한 장소입니다.'}</p><input class="inp" id="mmo" maxlength="40" autocomplete="off" placeholder="메모 (선택, 40자까지)" aria-label="메모" value="${esc(UI.memo||'')}"><p class="sml dim">메모를 적고 장소를 누르면 함께 저장됩니다.</p><div class="gr">${c.rooms.map((r,i)=>`<button data-a="mark:${i}">${r.icon} ${r.name}</button>`).join('')}</div><button class="btn" data-a="memo">📝 장소 없이 메모만 저장</button>`}
 else if(f.t==='clk'){const e=c.logs[f.li].e.find(x=>x.id===f.id),L=evtList();b=`<h2>이 일은 실제로 몇 시였나요?</h2><p class="ev">${evText(f.li,e)}</p>${L.length?`<h3>공통 시각표에서 고르기</h3><div class="gr" style="grid-template-columns:1fr">${L.map(x=>`<button data-a="clkset:${x.t}">${evtTxt(x)}</button>`).join('')}</div><p class="sml dim">내 기록과 같은 일을 고르세요.</p>`:''}<h3>직접 넣기</h3><div class="stp"><button data-a="clkstep:-10">−10</button><button data-a="clkstep:-1">−1</button><b class="num">${hhmm(f.cur)}</b><button data-a="clkstep:1">+1</button><button data-a="clkstep:10">+10</button></div><p class="dim" style="text-align:center">기기에 적힌 시각 <span class="num">${hhmm(e.shown)}</span></p><button class="btn pri" data-a="clkset:${f.cur}">이 시각으로 맞추기</button>`}
 else if(f.t==='sayat'){const d=c.seats[me()].docs.find(d=>d.id===f.id);b=`<h2>${josa(DATA.events[d.evk].name,'은','는')} 언제였나요?</h2><p class="dim">시각을 모르면 다른 수사관에게 물어보세요.</p><div class="gr">${range(9).map(i=>`<button data-a="pinsay:${f.id}:${i}">${slotTxt(c,i)}</button>`).join('')}</div>`}
 else if(f.t==='offs'){const v=offOf(f.k);b=`<h2>시계 오차 직접 조절</h2><p class="v" style="text-align:center;font-size:20px;font-weight:800;color:var(--am)">${v?'실제보다 '+offTxt(v):'오차 없음'}</p><div class="stp"><button data-a="dial:-10">−10</button><button data-a="dial:-1">−1</button><button data-a="dial:0">0</button><button data-a="dial:1">+1</button><button data-a="dial:10">+10</button></div>`}
 else if(f.t==='slot'){const fr=Object.entries(S.board).filter(([k,m])=>m.s===f.s&&k.endsWith('/f'));b=`<h2>${slotTxt(c,f.s)} 영상 기록</h2>${fr.map(([k,m])=>{const id=k.split('/')[0],w=Object.entries(S.board).filter(([q,x])=>q.startsWith(id+'/')&&x.p>=0).map(([,x])=>c.sus[x.p].name);return`<p>🎥 <b>${c.rooms[m.r].name}</b>: ${w.length?w.join(', ')+'만 있었음':'용의자 없음'}</p>`}).join('')||'<p class="dim">이 시각의 영상이 아직 올라오지 않았습니다. CCTV 담당 수사관이 사람마다 이름을 붙이고 📌을 누르면 여기에 모입니다.</p>'}<button class="btn" data-a="cross:T${f.s}">범행 시각 표시 바꾸기 (표시 → 제외 → 지움)</button>`}
 return h+`<div class="sh" data-a="close"><div role="dialog" data-a="noop">${b}<button class="btn" data-a="close">닫기</button></div></div>`}

/* 결말 */
function vEnd(){const c=theCase(),win=S.out==='win',R=c.report,i=Math.min(UI.rep,R.length);
 const st=S.stat.map((x,k)=>({...x,k})),bb=[...st].sort((a,b)=>b.b-a.b)[0],bl=[...st].sort((a,b)=>a.r-b.r)[0];
 return`<div class="pg" style="overflow:hidden"><div style="text-align:center;padding:12px 0"><div class="stamp" style="display:inline-block;${i?'animation:none;':''}color:${win?'var(--ok)':'var(--red)'}">${win?'사건 해결':'미해결'}</div></div>
 <p style="text-align:center;font-size:18px">${win?`수사 등급 <b style="font-size:34px;color:var(--am)">${rank()}</b>${S.tm===3?'':`<br>남은 시간 ${mmss(S.left)}`}`:S.why==='time'?'수사 시간이 모두 지났습니다.':S.why==='give'?'수사를 포기했습니다.':'추리 기회를 모두 썼습니다.'}</p>
 ${S.diff===3?`<p style="text-align:center">다음 사건은 <b class="num" style="font-size:24px;color:var(--am)">${S.al}단계</b>${S.st>1?` · ${S.st}건 연속 해결 중`:''}</p>`:''}
 ${!S.solo&&win&&bb.b?`<p class="dim" style="text-align:center">기록왕 ${esc(nameOf(bb.k))} · 절약왕 ${esc(nameOf(bl.k))}</p>`:''}
 <button class="btn" data-a="rev">추리 화면 다시 보기</button>${!win&&isHost()?`<button class="btn red" data-a="cont">같은 사건에 한 번 더 도전</button><p class="sml dim" style="text-align:center">진상을 보기 전에 누르세요. 추리 기회 1번을 더 받고, 남은 시간이 10분보다 적으면 10분으로 채웁니다.</p>`:''}
 <h2>사건의 재구성</h2><p class="dim">${esc(c.title)}</p>${R.slice(0,i).map(([h,t])=>`<div class="rp"><h3>${h}</h3><p>${esc(t)}</p></div>`).join('')}
 ${i<R.length?`<button class="btn pri" data-a="rep">${i?'다음 진상':'진상 보기'} (${i+1}/${R.length})</button><button class="btn sm" data-a="repall">한꺼번에 보기</button>`:`<div class="box"><h3>범인의 계획</h3>${(c.plan.length?c.plan:['A']).map(t=>`<p><b>${MOVES[t][0]} ${MOVES[t][1]}</b></p>`).join('')}<p class="dim sml">${esc(caseNo())}</p></div>`}
 ${isHost()?`<button class="btn ${i<R.length?'':'pri'}" data-a="again">다음 사건 준비하기</button>`:'<p class="dim" style="text-align:center">방장이 다음 사건을 준비할 수 있습니다.</p>'}<button class="btn sm" data-a="askleave">나가기</button></div>`}
const mmss=ms=>{const s=Math.max(0,Math.ceil(ms/1000));return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')};

/* ---- 1초마다 ---- */
let LB=0;
function tickUI(){document.querySelectorAll('[data-ck]').forEach(e=>{const d=new Date();e.textContent=hhmm(d.getHours()*60+d.getMinutes()+ +e.dataset.ck)});
 if(S&&UI.rev&&$('#tm'))$('#tm').textContent=mmss(S.tm===3?elapsed()+S.spent:Math.max(0,remain()));if(!S||S.phase!=='play')return;const t=$('#tm');if(!t)return;const r=remain(),un=S.tm===3;t.textContent=un?mmss(elapsed()+S.spent):mmss(r);t.classList.toggle('hot',!un&&r<120000);const tt=$('#twt');if(tt&&S.ix)tt.textContent=mmss(S.ix.end-elapsed());const b=$('#tbar');if(b)b.style.width=(un?100:Math.max(0,Math.min(100,r/S.limit*100)))+'%';
 if(!un&&r<60000&&r>0&&S.run&&Date.now()-LB>950){LB=Date.now();SFX.beat()}
 const c=theCase(),key=S.code+S.seed+S.games+'/'+me(),n=docsOf(c,me()).filter(isIn).length;if(UI.nk!==key){UI.nk=key;UI.newd=n}else if(n>UI.newd){UI.newd=n;SFX.news();buzz([120,80,120]);toast('📨 속보! 새 자료가 도착했습니다',4500);if(!UI.sheet&&!UI.drag)render()}}
setInterval(tickUI,500);

/* ---- 조작 ---- */
function setOff(k,v){loc().off[k]=Math.max(-59,Math.min(59,v));saveL()}
document.addEventListener('fullscreenchange',()=>render());
document.addEventListener('input',e=>{if(e.target.id==='mmo'){UI.memo=e.target.value;return}if(e.target.id==='vol'){DEVS.vol=+e.target.value;$('#vv').textContent=DEVS.vol;saveD();return}});
document.addEventListener('change',e=>{if(e.target.id==='vol'){render();tone(880,.18,'triangle',.14)}});
const nmv=()=>{const v=($('#nm')&&$('#nm').value||'').trim();if(!v){toast('이름을 먼저 적어 주세요.');$('#nm')&&$('#nm').focus();return null}LS.s('name',v);return v};
async function busy(t,f){UI.busy=t;render();try{await f()}catch(e){toast(typeof e==='string'?e:'문제가 생겼습니다. 다시 시도해 주세요.',5000)}UI.busy='';render()}
function pin(ids){const c=theCase(),out=[];let bad=0,n=0;for(const id of ids){const li=+id.split('-')[0],e=c.logs[li].e.find(e=>e.id===id),m=marksOf(c,li,e);if(!m.l.length)continue;for(const k in S.board)if(k.startsWith(id+'/')&&!m.l.some(x=>x.id===k))out.push({id:k,r:null});if(m.s<0){bad++;continue}n++;out.push(...m.l)}
 if(out.length)op({t:'mark',l:out});if(bad)toast(`${bad}건은 사건 시간대를 벗어났습니다. 시계를 다시 맞춰 보세요.`,4500);else if(n)toast(`${n}건을 수사판에 올렸습니다.`,1800);else toast('먼저 이름을 붙여야 올릴 수 있습니다.')}
const ACT={
 view:v=>{const n=$('#nm');if(n&&n.value.trim())LS.s('name',n.value.trim());UI.view=v;render()},
 mkroom:()=>{const n=nmv();if(n)busy('방을 만드는 중…',async()=>{await openHost(n);wake();push()})},
 dojoin:()=>{const cd=$('#cd').value.trim();UI.code=cd;if(!/^\d{4}$/.test(cd))return toast('방 번호는 숫자 네 자리입니다.');const n=nmv();if(n)busy('방에 들어가는 중…',async()=>{await join(cd,n);wake()})},
 resHost:()=>{resumeHost(LS.g('host'));wake()},resJoin:()=>{const j=LS.g('join');busy('방에 다시 들어가는 중…',()=>join(j.code,j.name).catch(e=>{LS.d('join');throw e}))},
 resSolo:()=>{const o=LS.g('solo');NET.gen++;NET.mode='solo';NET.me=0;S=o.S;RXAT=Date.now();if(S.phase==='verdict')afterVerdict();push()},
 solo:()=>{NET.gen++;NET.mode='solo';NET.me=0;NET.code='0';S=newState('solo'+Date.now(),'나');S.solo=true;S.tm=3;UI.seat=0;RXAT=Date.now();push()},
 'solo-seat':i=>{UI.seat=+i;render()},
 broke:()=>op({t:'broke'}),full:()=>{const d=document;try{(d.fullscreenElement?d.exitFullscreen():d.documentElement.requestFullscreen({navigationUI:'hide'})).catch(()=>toast('이 브라우저에서는 전체 화면을 쓸 수 없습니다.'))}catch(_){toast('이 브라우저에서는 전체 화면을 쓸 수 없습니다.')}},
 set:(k,v)=>op({t:'set',[k]:+v}),kick:i=>op({t:'kick',i:+i}),open:()=>op({t:'open'}),ready:()=>op({t:'ready'}),force:()=>op({t:'ready',force:true}),
 seed:()=>{UI.sheet='seed';render()},seedok:()=>{const v=+$('#sd').value;if(!(v>=1&&v<=999999))return toast('1부터 999999 사이의 번호를 적어 주세요.');UI.sheet='cfg';op({t:'set',seed:Math.floor(v)});render()},
 tab:k=>{UI.tab=k;render();scrollTo(0,0)},sheet:k=>{const n=$('#nm');if(!S&&n&&n.value.trim())LS.s('name',n.value.trim());UI.sheet=k;render()},close:()=>{UI.sheet=null;render()},noop:()=>{},
 askleave:()=>{if(S&&S.phase==='lobby'&&!isHost()||S.solo)return leave();UI.sheet='leave';NET.down?leave():render()},leave:()=>{UI.sheet=null;leave()},
 pause:()=>op({t:'pause'}),dev:k=>{DEVS[k]=!DEVS[k];saveD();if(k==='vib')buzz(120);if(k==='wake')wake();render()},zoom:v=>{DEVS.zoom=+v;saveD();render()},mute:()=>{if(DEVS.vol){DEVS.pv=DEVS.vol;DEVS.vol=0}else DEVS.vol=DEVS.pv||70;saveD();render();SFX.tick()},
 cfg:(k,v)=>op({t:'set',cf:{[k]:+v}}),cfreset:()=>op({t:'set',reset:true}),giveup:()=>{UI.sheet=null;op({t:'giveup'})},
 rev:()=>{UI.rev=true;UI.open=S.out==='win'||UI.rep>=theCase().report.length;if(!S.solo)UI.seat=NET.me;render()},revoff:()=>{UI.rev=false;render()},cont:()=>op({t:'cont'}),hint:q=>solop({t:'hint',q}),
 clk:id=>{const li=parseInt(id),e=theCase().logs[li].e.find(e=>e.id===id);UI.sheet={t:'clk',li,id,cur:fix(li,e)};render()},clkstep:d=>{UI.sheet.cur+=+d;render()},
 clkset:t=>{const f=UI.sheet,l=theCase().logs[f.li],e=l.e.find(e=>e.id===f.id),ad=l.e.findIndex(x=>x.type==='admin'),k=String(f.li)+(ad>=0&&l.e.indexOf(e)>ad?'b':''),v=e.shown-t;if(Math.abs(v)>59)return toast('기기 시각과 1시간 넘게 차이 납니다. 다른 일을 고르지 않았는지 확인하세요.');setOff(k,v);UI.sheet=null;shareSeg(k);toast('시계를 옮겼습니다. 맞았는지는 다른 기록과 비교해 보세요.',2600);render()},
 share:k=>{shareSeg(k);toast('공통 시각표에 올렸습니다.',1800)},shref:()=>{const r=theCase().ref;solop({t:'evt',src:'ref',l:[{k:r.k,t:r.t}]});toast('공통 시각표에 올렸습니다.',1800)},
 offs:k=>{UI.sheet={t:'offs',k};render()},dial:d=>{const k=UI.sheet.k;setOff(k,+d?offOf(k)+ +d:0);render()},mk:k=>{UI.mk=k;render()},
 pinsay:(id,at)=>{const c=theCase(),d=c.seats[me()].docs.find(d=>d.id===id);let s=at===undefined?d.s:+at;if(d.evk&&at===undefined){UI.sheet={t:'sayat',id};return render()}UI.sheet=null;solop({t:'mark',l:[{id:`y${me()}-${d.id}/y`,s,p:d.p,r:d.r,k:'say'}]});toast('진술로 올렸습니다.',1800);render()},
 clock:li=>solop({t:'clock',li:+li}),restore:id=>solop({t:'restore',id}),
 tag:(li,k)=>{UI.sheet={t:'tag',li:+li,k};render()},settag:i=>{const f=UI.sheet,L=loc(),k=f.li+':'+f.k;if(+i<0)delete L.tag[k];else{for(const q in L.tag)if(q.startsWith(f.li+':')&&L.tag[q]===+i)delete L.tag[q];L.tag[k]=+i}saveL();UI.sheet=null;render()},
 rcode:k=>{UI.sheet={t:'rcode',k};render()},setrc:i=>{loc().rc[UI.sheet.k]=+i;saveL();UI.sheet=null;render()},
 pin:id=>pin([id]),pinall:li=>pin(theCase().logs[li].e.map(e=>e.id)),
 cross:k=>{if(k[0]==='T')UI.sheet=null;op({t:'cross',k});render()},cell:(s,p)=>{UI.memo='';UI.sheet={t:'cell',s:+s,p:+p};render()},slot:s=>{UI.sheet={t:'slot',s:+s};render()},
 mark:r=>{const f=UI.sheet;UI.sheet=null;solop({t:'mark',l:[{id:`m${me()}-${f.s}-${f.p}/${UI.mk==='say'?'y':'h'}`,s:f.s,p:f.p,r:+r,k:UI.mk==='say'?'say':'hand',n:UI.memo}]});UI.memo='';render()},memo:()=>{const f=UI.sheet,n=(UI.memo||'').trim();if(!n)return toast('메모를 먼저 적어 주세요.');UI.sheet=null;UI.memo='';solop({t:'mark',l:[{id:`n${me()}-${f.s}-${f.p}-${Date.now()}/n`,s:f.s,p:f.p,r:-1,k:'memo',n}]});render()},unmark:k=>op({t:'mark',l:[{id:k,r:null}]}),
 pick:(j,i)=>{const L=loc();(L.pick[me()]=L.pick[me()]||{})[j]=+i;saveL();render()},
 seal:()=>{const p=loc().pick[me()],n=theCase().seats[me()].q.length;solop({t:'ans',a:range(n).map(j=>p[j])})},unseal:()=>solop({t:'ans',a:null}),
 rep:()=>{UI.rep++;render();scrollTo(0,document.body.scrollHeight)},repall:()=>{UI.rep=99;render()},again:()=>op({t:'again'})};
function solop(m){if(S.solo)apply(me(),m);else op(m)} // 혼자 연습: 지금 보고 있는 단말기의 수사관으로 행동
document.addEventListener('click',e=>{const t=e.target.closest('[data-a]');if(!t||t.disabled)return;const[a,...r]=t.dataset.a.split(':');if(ACT[a])ACT[a](...r)});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&UI.sheet)ACT.close();if(e.key==='Enter'){if(e.target.id==='mmo')return ACT.memo();if(e.target.id==='cd'||e.target.id==='nm'&&UI.view==='join')ACT.dojoin();else if(e.target.getAttribute&&e.target.getAttribute('role')==='button')e.target.dispatchEvent(new MouseEvent('click',{bubbles:true}))}});
render();
/* 안드로이드 뒤로 가기(제스처)로 게임이 꺼지지 않게 */
try{history.pushState(1,'')}catch(_){}
addEventListener('popstate',()=>{const stay=S||UI.sheet||UI.view!=='home';if(!stay){history.back();return}try{history.pushState(1,'')}catch(_){}if(UI.sheet)ACT.close();else if(S){UI.sheet='leave';render()}else ACT.view('home')});
