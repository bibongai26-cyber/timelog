/* 타임로그 수사대 — 사건 생성기 + 검증기 (화면과 무관한 순수 함수) */
const NS=9; // 10분 구간 9개
function mkRng(seed){let a=seed>>>0;const f=()=>{a=(a+0x6D2B79F5)>>>0;let t=a;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return((t^(t>>>14))>>>0)/4294967296};
 return{f,i:(a,b)=>a+Math.floor(f()*(b-a+1)),p:x=>f()<x,pick:l=>l[Math.floor(f()*l.length)],sh:l=>{l=l.slice();for(let i=l.length-1;i>0;i--){const j=Math.floor(f()*(i+1));[l[i],l[j]]=[l[j],l[i]]}return l}}}
const range=n=>Array.from({length:n},(_,i)=>i);
const hhmm=m=>{m=((m%1440)+1440)%1440;return String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0')};
function josa(w,a,b){const c=w.charCodeAt(w.length-1);return w+((c>=0xAC00&&c<=0xD7A3&&(c-0xAC00)%28)?a:b)}

/* 단계(lv)는 1부터 끝없이 올라갑니다. 단계가 오를수록 범인이 쓰는 속임수, 손상된 기록, 시계 오차가 늘고 시간은 조금씩 줄어듭니다. */
function levelOf(lv){const tier=lv<=3?0:lv<=6?1:2,b=(...a)=>a[[1,3,5,6,9,12,15].findIndex(m=>lv<=m)]??a[7];
 // 구간: 1, 2~3, 4~5, 6, 7~9, 10~12, 13~15, 16 이상
 return{tier,np:b(5,5,6,6,6,6,6,6),tools:b(4,5,6,6,6,6,6,6),moves:b([0,1],[1,1],[1,1],[1,2],[2,2],[2,3],[3,3],[3,4]),bad:b(3,9,9,9,9,9,9,9),masks:b(0,1,2,2,2,3,3,4),fill:b(.72,.72,.7,.7,.7,.68,.67,.65),wit:b(1,1,2,2,2,2,2,2),solo:b(.4,.6,.8,1,1,1,1,1),off:tier?Math.min(32,14+lv):20,time:lv<=12?1:Math.max(.7,1-(lv-12)*.02)}}
/* 범인의 계획: 정해진 트릭을 고르는 대신, 독립된 속임수 재료를 골라 조합한다.
   own: 자기 물건을 다른 방에 두기 / steal: 남의 물건을 현장에 남기기 / clock: 기록 장치 시계 바꾸기 / post: 피해자의 시계를 대신 차기(E) 또는 시신 옮기기(F) */
function planCrime(R,L){const n=R.i(L.moves[0],L.moves[1]),bag=['card','phone','steal'];if(L.tier)bag.push('clock','post','post2');const pl={own:[],steal:null,clock:false,post:''};
 let c=0;for(const m of R.sh(L.tier?bag:bag.slice(0,2))){if(c>=n)break;if(m==='card'||m==='phone'){pl.own.push(m)}else if(m==='steal')pl.steal=R.pick(['card','phone']);else if(m==='clock')pl.clock=true;else{if(pl.post)continue;pl.post=m==='post'?'E':'F'}c++}
 pl.own.sort();return pl}
const planKey=p=>[...p.own.map(k=>k==='card'?'B':'C'),p.steal==='card'?'D':p.steal==='phone'?'H':'',p.post,p.clock?'G':''].filter(Boolean);

function buildCase(seed,n,lv){
 const L=levelOf(lv),R=mkRng(Math.imul(seed+1,2654435761)^(n*7919)^(lv*104729));
 for(let t=0;t<40;t++){const plan=planCrime(R,L); // 풀 수 없는 계획이면 범인이 계획을 다시 세운다
  for(let a=0;a<400;a++){const c=attempt(R,n,L,plan);if(!c)continue;const v=solveCase(c);
   if(v.ok&&v.T===c.T&&v.K===c.K&&v.W===c.W&&v.liar===c.liar){c.seed=seed;c.lv=lv;c.tries=t*400+a+1;c.report=report(c);return c}}}
 throw Error('사건 생성 실패 '+[seed,n,lv]);
}

const fillT=(R,s,w)=>s.replace(/\{곳\}/g,w).replace(/\{(\d+)-(\d+)\}/g,(_,a,b)=>R.i(+a,+b));
function attempt(R,n,L,plan){
 const diff=L.tier,g2=plan.post,own=plan.own,stl=plan.steal;
 const set=R.pick(DATA.settings),PL=DATA.place[set.name],say1=a=>fillT(R,R.pick(a),PL.w),NP=L.np,P=range(NP),base=60*R.i(18,22),slotT=s=>base+s*10+R.i(0,9);
 const T=g2==='E'?R.i(3,6):R.i(3,6),K=R.i(0,NP-1),inn=P.filter(p=>p!==K);
 const ro=R.sh(range(8)),M=ro[0],F=g2==='F'?ro[1]:M,X=ro[2],free=ro.slice(3);
 // 카메라·카드 단말기가 있는 방
 let cams=[],doors=[];
 if(g2==='E')cams.push(M);if(g2==='F')cams.push(F);if(own.length)cams.push(X);if(own.includes('card'))doors.push(X);if(stl==='card')doors.push(M);
 const nc=n===5?5:4;for(const r of R.sh(range(8)))if(cams.length<nc&&!cams.includes(r)&&r!==M&&r!==F)cams.push(r);
 for(const r of R.sh(range(8)))if(doors.length<5&&!doors.includes(r)&&(r!==M||stl==='card'))doors.push(r);
 cams=R.sh(cams);
 // 흉기
 const W0=R.i(0,DATA.weapons.length-1),wt=DATA.weapons[W0],same=range(DATA.weapons.length).filter(i=>i!==W0&&DATA.weapons[i].w===wt.w&&DATA.weapons[i].r===wt.r);
 const others=R.sh(range(DATA.weapons.length).filter(i=>i!==W0&&!same.includes(i)));
 let wl=R.sh([W0,R.pick(same),...others.slice(0,L.tools-2)]);const W=wl.indexOf(W0),wr=R.sh(range(8).filter(r=>r!==M)).slice(0,6);
 const weapons=wl.map((i,k)=>({...DATA.weapons[i],room:wr[k]}));const wroom=weapons[W].room;
 const badRooms=weapons.filter((w,k)=>k!==W&&w.w===wt.w&&w.r===wt.r).map(w=>w.room);
 // 실제 동선
 const loc=P.map(()=>[]);const vl=[];
 for(let s=0;s<=T;s++)vl[s]=s===T?M:(s&&R.p(.45)?vl[s-1]:R.i(0,7));
 const T2=g2==='E'?T+2:-1;let B=-1,B2=-1;
 if(stl)B=R.pick(inn);if(g2==='F')B2=R.pick(inn.filter(p=>p!==B));
 for(const p of P)for(let s=0;s<NS;s++){let r=s&&R.p(.42)?loc[p][s-1]:R.i(0,7),g=0;
  const bad=r=>(p!==K&&s>=T&&r===M)||(s>T&&(r===M||(r===F&&g2==='F')))||(s===T&&g2==='F'&&r===F&&p!==B2)||(p===K&&s<T&&badRooms.includes(r))||(p===K&&s<=T&&s>=T-1&&s!==T&&r===M);
  while(bad(r)&&g++<60)r=R.i(0,7);if(bad(r))return null;loc[p][s]=r}
 loc[K][T]=M;if(B2>=0)loc[B2][T]=F;
 if(g2==='F')loc[K][T+1]=F;
 const camNoM=cams.filter(r=>r!==M&&r!==F);
 if(B>=0)loc[B][T]=R.pick(camNoM);
 if(g2==='E'){vl[T-1]=R.pick(cams);loc[K][T2]=R.pick(camNoM);if(vl[T-1]===M&&P.some(p=>loc[p][T-1]===M&&p===K))return null}
 const sw=R.i(0,T-1);loc[K][sw]=wroom;
 // 조작된 시계
 let gl=null,gu=-1,gd=0;
 if(plan.clock){gl=R.pick(['card','phone']);gu=T+R.pick([-1,1,-2]);if(gu<2||gu>=NS)return null;gd=(T-gu)*10;const pool=(gl==='card'?doors:range(8)).filter(r=>r!==M&&!(gu<T&&badRooms.includes(r)));if(!pool.length)return null;if(gu===sw){if(!pool.includes(wroom))return null}else loc[K][gu]=R.pick(pool)}
 // --- 흔적 고르기 ---
 const frames=new Map(),cards=new Map(),phones=new Map();const fk=(r,s)=>r*10+s,tk=(p,s)=>p*10+s;
 const addF=(r,s,key)=>{const k=fk(r,s);if(!frames.has(k)||key)frames.set(k,{r,s,key:key||false})};
 const addC=(p,s,r,key)=>{const k=tk(p,s)+(r===undefined?0:1000);if(!cards.has(k)||key)cards.set(k,{p,s,r:r===undefined?loc[p][s]:r,key:key||false})};
 const addP=(p,s,r,key)=>{const k=tk(p,s);if(!phones.has(k)||key)phones.set(k,{p,s,r:r===undefined?loc[p][s]:r,key:key||false})};
 const trace=(p,s,key,noF)=>{const o=[];if(!noF&&cams.includes(loc[p][s])&&!(loc[p][s]===M&&s===T))o.push('f');if(doors.includes(loc[p][s]))o.push('c','c');o.push('p','p');const k=R.pick(o);k==='f'?addF(loc[p][s],s,key):k==='c'?addC(p,s,undefined,key):addP(p,s,undefined,key)};
 for(const p of inn){if(p===B)addF(loc[p][T],T,true);else trace(p,T,true)}
 if(own.length){addF(X,T,true);if(own.includes('card'))addC(K,T,X,true);if(own.includes('phone'))addP(K,T,X,true)}
 if(stl==='card')addC(B,T,M,true);
 if(stl==='phone')addP(B,T,M,true);
 if(g2==='E'){addF(M,T+1,true);addF(vl[T-1],T-1,true);addF(loc[K][T2],T2,true)}
 if(g2==='F')addF(F,T,true);
 if(gl)gl==='card'?addC(K,gu,undefined,true):addP(K,gu,undefined,true);
 trace(K,sw,true);
 // 거짓말쟁이와 진술
 const liar=R.pick(inn.filter(p=>p!==B)),vouch=diff>0&&R.p(.5);
 const ls=vouch?T:R.pick(range(NS).filter(s=>s!==T));if(!vouch)trace(liar,ls,true);
 // 사건 공통 이벤트(시계 맞추기용)
 const ets=R.sh(Object.keys(DATA.events).filter(k=>!PL.no.includes(k))).slice(0,n===5?5:4),es=R.sh(range(NS)).slice(0,ets.length),ev=ets.map((k,i)=>({k,s:es[i],t:slotT(es[i])}));
 // 수사판에서 끝까지 비는 칸(hole)을 먼저 정하고, 나머지는 어느 기록에든 남긴다.
 // 범행 앞뒤 시각에는 주로 다른 사람 한 명만 비게 해서, 시각을 잘못 짚으면 엉뚱한 사람이 의심받는다.
 const has=(p,s)=>frames.has(fk(loc[p][s],s))||cards.has(tk(p,s))||phones.has(tk(p,s));
 const hole=new Set(),dig=(s,who)=>{const c=who.filter(p=>!hole.has(tk(p,s))&&!has(p,s)&&!(p===K&&s===T));if(!c.length)return false;hole.add(tk(R.pick(c),s));return true};
 for(const s of new Set([T-1,T+1,T2]))if(s>=0&&s<NS){dig(s,inn);if(R.p(.35))dig(s,inn)}
 const want=Math.round(NP*NS*(1-L.fill));for(const s of R.sh(range(NS)))if(s!==T&&hole.size<want&&!P.some(p=>hole.has(tk(p,s))))dig(s,P);
 for(let g=0;g<200&&hole.size<want;g++){const s=R.i(0,NS-1);if(s!==T&&(g>99||Math.abs(s-T)>1&&s!==T2))dig(s,P)}
 // 채우기: 아직 비어 있는 칸을 영상 → 카드 → 휴대폰 순으로 골고루 메운다
 const canF=(r,s)=>!(r===M&&s>=T)&&!(r===F&&s>T)&&!(r===M&&g2==='E')&&!P.some(p=>loc[p][s]===r&&hole.has(tk(p,s)));
 const need=(r,s)=>P.filter(p=>loc[p][s]===r&&!has(p,s)).length,spot=R.sh(cams.flatMap(r=>range(NS).map(s=>[r,s])));
 for(const[r,s]of spot.filter(([r,s])=>s!==T&&canF(r,s)&&!P.some(p=>loc[p][s]===r)).slice(0,R.i(1,2)))addF(r,s); // 빈 방 영상도 섞는다
 for(let nf=n===5?18:diff?15:13;frames.size<nf;){let b=null,m=0;for(const[r,s]of spot)if(!frames.has(fk(r,s))&&canF(r,s)){const k=need(r,s);if(k>m){m=k;b=[r,s]}}if(!b)break;addF(...b)}
 const rest=R.sh(P.flatMap(p=>range(NS).map(s=>[p,s]))).filter(([p,s])=>!(p===K&&s===T)&&!hole.has(tk(p,s))&&!has(p,s)),dr=([p,s])=>doors.includes(loc[p][s]);
 for(const[p,s]of rest)if(!dr([p,s]))addP(p,s);for(const[p,s]of rest)if(dr([p,s]))cards.size<=phones.size?addC(p,s):addP(p,s);
 // --- 신원 ---
 const names=R.sh(DATA.suspects).slice(0,NP),nicks=R.sh(DATA.nicks).slice(0,NP),hats=R.sh(DATA.hats),items=R.sh(DATA.items),co=R.sh(range(6)).slice(0,diff?4:5);
 const nums=new Set();while(nums.size<NP)nums.add(String(R.i(102,989)));const nl=[...nums];
 const coats=R.sh(range(NP).map(i=>co[i%co.length]));
 const sus=names.map(([name,job],i)=>({name,job,coat:coats[i],hat:DATA.hats.indexOf(hats[i]),item:DATA.items.indexOf(items[i]),card:nl[i],nick:nicks[i]}));
 // --- 기록 장치 ---
 const logs=[];
 const camGroups=n===5?[cams.slice(0,3),cams.slice(3)]:[cams];
 camGroups.forEach((g,i)=>logs.push({kind:'cctv',title:n===5?'CCTV '+'ABC'[i]+'구역':'CCTV',rooms:g.slice(),e:[...frames.values()].filter(f=>g.includes(f.r)).map(f=>({t:slotT(f.s),type:'frame',s:f.s,r:f.r,who:P.filter(p=>loc[p][f.s]===f.r),v:f.r===M&&f.s>T?2:(f.s<=T&&vl[f.s]===f.r?1:0),key:f.key}))}));
 if(g2==='E'){const l=logs.find(l=>l.rooms.includes(M));l.e.push({t:slotT(T),type:'nosig',s:T,r:M})}
 const cl={kind:'card',title:'출입·보안 시스템',rooms:doors.slice(),e:[...cards.values()].map(c=>({t:slotT(c.s),type:'card',s:c.s,r:c.r,p:c.p,key:c.key}))};logs.push(cl);
 cl.e.push({t:slotT(T),type:'noise',s:T,r:M});
 // ‘쿵’ 소리: 진짜 하나와 헷갈리는 소리들. 범행 무렵에도 다른 방에서 소리가 난다(시신이 옮겨진 사건은 제외)
 for(let i=0,g=0,q=diff?3:2;i<q&&g<60;g++){const s=i||g2==='F'?R.i(0,NS-1):T+R.pick([-1,1]),r=R.i(0,7),nr=s>=T-2&&s<=T+2;if(s===T||(nr&&(r===M||r===F||g2==='F'))||cl.e.some(x=>x.type==='noise'&&x.s===s))continue;cl.e.push({t:slotT(s),type:'noise',s,r});i++}
 logs.push({kind:'phone',title:'휴대폰 접속 기록',e:[...phones.values()].map(c=>({t:slotT(c.s),type:'phone',s:c.s,r:c.r,p:c.p,key:c.key}))});
 const wl2={kind:'watch',title:'피해자의 스마트워치',e:[]},bpm=R.i(62,78);
 // 심장 박동은 가끔만 잰다. 마지막 박동과 ‘반응 없음’ 사이 어딘가가 범행 시각이고, 좁히려면 다른 기록이 필요하다
 const lastP=g2==='E'?T2-1:T-(T>3&&R.p(.5)?2:1),endS=g2==='E'?T2:Math.min(NS-1,T+(R.p(.5)?2:1));
 for(let s=0;s<=lastP;s++){if(s===T&&g2==='E'){wl2.e.push({t:slotT(s),type:'wear',s});continue}if(R.p(.25)&&s<lastP)continue;wl2.e.push({t:slotT(s),type:'pulse',s,bpm:(g2==='E'&&s>T?bpm+22:bpm)+R.i(-3,3)})}
 if(R.p(.5)){const s=R.i(0,Math.max(0,T-2));wl2.e.push({t:slotT(s),type:'wear',s})}
 for(let s=endS;s<NS;s++)if(s===endS||R.p(.5))wl2.e.push({t:slotT(s),type:'none',s});
 const msgs=R.sh(DATA.msgs);R.sh(P).slice(0,2).forEach((p,i)=>{const s=R.i(0,T-1);wl2.e.push({t:slotT(s),type:'msg',s,p,text:msgs[i]})});
 logs.push(wl2);
 // 이벤트를 기록 장치끼리 사슬처럼 공유
 const ref=ev[0],order=R.sh(range(logs.length)),known=[ev[0]];let pool=ev.slice(1);
 if(gl){const gi=logs.findIndex(l=>l.kind===gl);order.splice(order.indexOf(gi),1);order.push(gi)}
 logs.forEach(l=>l.ev=new Set());
 // 설정 변경 줄(조작 또는 속임수용)
 let adminLogs=[];
 if(gl)adminLogs.push([logs.find(l=>l.kind===gl),gd]);
 if(diff&&R.p(.55)){const l=R.pick(logs.filter(l=>l.kind!==gl));adminLogs.push([l,0])}
 const offs=new Set([0]);
 for(const l of logs){let o;do{o=(diff?R.i(3,L.off):5*R.i(1,4))*(R.p(.5)?1:-1)}while(offs.has(o));offs.add(o);l.off=o;l.off2=null;l.adm=null}
 if(logs.length>L.bad)for(const l of R.sh(logs).slice(L.bad)){l.off=0;l.ok=true} // 낮은 단계에는 정확하다고 확인된 시계가 섞여 있다
 // 공통 사건이 아니라 누군가의 자료로만 맞출 수 있는 시계
 const docL=R.sh(logs.filter(l=>!l.ok&&!adminLogs.some(a=>a[0]===l))).slice(0,L.wit);
 {const f=order.findIndex(li=>!docL.includes(logs[li]));[order[0],order[f]]=[order[f],order[0]]}
 order.forEach((li,i)=>{const l=logs[li];const link=diff===0&&i<2?known[0]:(i===0?known[0]:R.pick(known.slice(-2)));if(!docL.includes(l))l.ev.add(link);if(pool.length){const x=pool.shift();l.ev.add(x);known.push(x)}});
 for(const[l,d]of adminLogs){const as=d?R.i(1,Math.min(gu,T)-1):R.i(2,6);if(as<1)return null;const at=base+as*10+9.5;l.adm=at;l.off2=l.off+d;
  const bf=known.filter(e=>e.t<at),af=known.filter(e=>e.t>at);if(!bf.length||!af.length)return null;
  if(![...l.ev].some(e=>e.t<at))l.ev.add(R.pick(bf));if(![...l.ev].some(e=>e.t>at))l.ev.add(R.pick(af))}
 if(diff&&logs.filter(l=>l.ev.has(ref)).length>2)return null;
 for(const l of logs)if(R.p(L.solo)){const s=R.i(0,NS-1);l.e.push({t:slotT(s),type:'solo',s,txt:say1(DATA.solo[l.kind])})}
 logs.forEach((l,li)=>{for(const e of l.ev)l.e.push({t:e.t,type:'event',k:e.k,s:e.s,txt:say1(DATA.events[e.k][l.kind])});if(l.adm!==null)l.e.push({t:l.adm,type:'admin'});
  l.ev=undefined;l.e.sort((a,b)=>a.t-b.t||(a.type<b.type?-1:a.type>b.type?1:0)||(a.p||0)-(b.p||0)||(a.r||0)-(b.r||0));
  l.e.forEach((e,i)=>{e.id=li+'-'+i;e.shown=Math.floor(e.t)+(l.adm!==null&&e.t>l.adm?l.off2:l.off);if(e.type==='admin')e.shown=Math.floor(e.t)+l.off})});
 // 자료 단서: 어떤 기록 한 줄의 정확한 시각을 다른 사람이 알고 있다 / 두 시계의 차이를 안다
 const wit=[],lk=x=>`${DATA.coats[x.coat][0]} 옷에 ${{'맨머리':'머리카락이 없는','긴 머리':'머리가 긴'}[DATA.hats[x.hat]]||josa(DATA.hats[x.hat],'을','를')+' 쓴'} 사람`;
 for(const l of docL){const li=logs.indexOf(l);
  if(diff&&wit.length&&R.p(.5)){const o=R.pick(logs.filter(x=>x!==l&&x.adm===null));if(!o)return null;const d=l.off-o.off;if(!d)return null;wit.push({type:'diff',a:li,b:logs.indexOf(o),d,h:'어제 작성한 시계 점검표',txt:`${l.title} 시계는 ${o.title} 시계보다 ${Math.abs(d)}분 ${d>0?'빠르다':'느리다'}.`});continue}
  const sig=e=>e.type==='frame'?e.r+'/'+e.who.join()+'/'+e.v:e.type==='msg'?e.text:e.r+'/'+e.p;
  const c=l.e.filter(e=>['card','phone','frame','msg'].includes(e.type)&&e.s!==T&&!(e.type==='frame'&&(e.v===2||!e.who.length||e.who.length>2))&&l.e.filter(x=>x.type===e.type&&sig(x)===sig(e)).length===1);
  if(!c.length)return null;const e=R.pick(c);e.wit=true;const[h,b]=R.pick(DATA.wit[l.kind]),x=sus[e.p];
  const it=e.type==='frame'?(e.who.map(p=>lk(sus[p])).join('과 ')+(e.v===1?'과 피해자':'')).replace(/자$/,'자가').replace(/사람$/,'사람이'):e.type==='msg'?e.text:l.kind==='card'?x.card:x.nick;
  const f=t=>t.replace('{방}을',josa(e.r>=0&&set.rooms[e.r]?set.rooms[e.r][0]:'','을','를')).replace('{방}',e.r>=0&&set.rooms[e.r]?set.rooms[e.r][0]:'').replace('{것}',it).replace('{누구}',x?x.nick:'');
  wit.push({type:'wit',li,eid:e.id,t:Math.floor(e.t),h:f(h),txt:f(b)})}
 // 손상된 기록
 for(const l of logs){if(l.kind==='watch')continue;const m=R.sh(l.e.filter(e=>['frame','card','phone'].includes(e.type)&&!e.wit&&(diff||!e.key)&&!(e.p===K&&(e.s===T||e.s===gu))&&!(e.p===B&&e.s===T&&e.r===M)&&!(e.type==='frame'&&!e.who.length&&!e.v&&!e.key)));m.slice(0,n===5&&l.kind==='cctv'?Math.ceil(L.masks/2):L.masks).forEach(e=>e.mask=true)}
 // --- 좌석 배분 ---
 const seatOrder=R.sh(range(n)),seats=range(n).map(()=>({logs:[],docs:[]}));
 logs.forEach((l,i)=>{let s;if(i<n)s=seatOrder[i];else s=seatOrder[1];l.seat=s;seats[s].logs.push(i)});
 const load=seats.map(s=>s.logs.length*3);const give=(d,ex=[])=>{const c=range(n).filter(i=>!ex.includes(i));const mn=Math.min(...c.map(i=>load[i]));const s=R.pick(c.filter(i=>load[i]===mn));load[s]+=d.wt||1;d.id='d'+(give.k=(give.k||0)+1);d.at=d.at||0;seats[s].docs.push(d);return s};give.k=0;
 const holders=k=>logs.filter(l=>l.kind===k).map(l=>l.seat);
 const lookTxt=x=>`${DATA.coats[x.coat][0]} 옷 · ${DATA.hats[x.hat]} · ${DATA.items[x.item]==='빈손'?'손에 든 것 없음':DATA.items[x.item]}`;
 const idd=[];const skip={look:-1,card:-1,nick:-1};if(diff)for(const k in skip)skip[k]=R.i(0,NP-1);
 for(const p of P){for(const k of ['look','card','nick'])if(skip[k]!==p)idd.push({type:'id',k,p,val:k==='look'?lookTxt(sus[p]):sus[p][k],wt:.45})}
 for(const d of R.sh(idd))give(d,holders({look:'cctv',card:'card',nick:'phone'}[d.k]));
 give({type:'ref',k:ref.k,t:ref.t,txt:say1(DATA.events[ref.k].ref)});
 for(const w of wit)give(w,w.type==='wit'?[logs[w.li].seat]:[]); // 자기 기록의 단서는 다른 사람이 가진다
 const wi=R.sh(range(weapons.length)),wh=Math.ceil(wi.length/2);give({type:'store',list:wi.slice(0,wh).sort()});give({type:'store',list:wi.slice(wh).sort()});
 give({type:'autopsy',part:0});give({type:'autopsy',part:1,at:300});
 // 방 코드
 const codes={ap:null,door:null},cm=diff===0?[]:diff===1?[R.pick(['ap','door'])]:['ap','door'];
 for(const k of cm){const ns=R.sh(range(8)).map(x=>k==='ap'?'AP-'+(x+1):'D'+(x*7+11));codes[k]=ns;const rs=k==='ap'?range(8):doors.slice().sort();const h=R.sh(rs),half=Math.ceil(h.length/2);
  give({type:'codes',k,rooms:h.slice(0,half).sort()},holders(k==='ap'?'phone':'card'));give({type:'codes',k,rooms:h.slice(half).sort()},holders(k==='ap'?'phone':'card'))}
 // 진술
 const evAt=s=>ev.find(e=>e.s===s);
 const say=P.map(p=>{let s,r,w=-1;
  if(p===liar){s=ls;r=vouch&&own.length?X:R.pick(range(8).filter(x=>x!==loc[p][s]&&x!==M&&x!==F));if(vouch)w=K}
  else if(p===K){s=T;r=own.length?X:R.pick(range(8).filter(x=>x!==M&&x!==F))}
  else{s=R.pick(range(NS).filter(s=>s!==T||(p!==B&&p!==B2)));r=loc[p][s];if(R.p(.3)){const m=inn.filter(q=>q!==p&&loc[q][s]===r);if(m.length)w=R.pick(m)}}
  return{type:'say',p,s,r,w,evk:evAt(s)&&R.p(.6)?evAt(s).k:null}});for(const d of say)if(d.evk)d.said=say1(DATA.events[d.evk].said);
 if(vouch)say[K].r=say[liar].r;
 R.sh(P).forEach((p,i)=>{say[p].at=i>=NP-2?600:0;give(say[p])});
 const motives=R.sh(DATA.motives).slice(0,NP);
 if(n===5){const h=R.sh(P);const mk=R.pick(['card','nick','look']);[h.slice(0,3),h.slice(3)].forEach(l=>give({type:'motive',k:mk,list:R.sh(l)},[]))}
 const pk=planKey(plan),lab=pk.length?R.sh(pk).slice(0,2):['A'];
 give({type:'lab',tricks:lab,at:L.moves[1]?-1:0}); // at -1 = 제한 시간의 75% 무렵 (net.js의 dueOf)
 seats.forEach(s=>s.docs.sort((a,b)=>(a.at-b.at)));
 // 질문 배정
 const qs=['K','T','W','L'];if(n===5)qs.push('Mo');const q=R.sh(qs),qa=range(n).map(i=>[q[i]]);if(n===3)qa[R.i(0,2)].push(q[3]);seats.forEach((s,i)=>s.q=qa[i]);
 const adj=R.pick(['멈춘 시계','어긋난 11분','거짓말하는 시계','두 번째 그림자','사라진 10분','마지막 목격자','닫힌 문','붉은 외투','침묵의 증인','엇갈린 발자국','잃어버린 시간','아무도 없던 방']);
 return{ver:1,n,diff,plan:pk,timeK:L.time,set:{name:set.name,place:set.place,line:set.line},title:set.name+' — '+adj,rooms:set.rooms.map(([name,icon])=>({name,icon})),
  victim:{name:R.pick(DATA.victims),title:R.pick(set.v)},sus,base,T,K,M,F,X,B,B2,T2,W,weapons,liar,vouch,motives,wound:wt.w,residue:wt.r,logs,seats,ev,ref,wit,codes,loc,vl,say,cams,doors,G:{l:gl,u:gu,d:gd},own,stl,
  lieWhy:R.pick(vouch?DATA.lieVouch:DATA.lies),look:lookTxt,P};
}

/* 기록만 보고(정답을 모르는 상태로) 사건을 푼다. 플레이어가 따라갈 추리 순서와 같다. */
function solveCase(c){
 const bad=m=>({ok:false,why:m});const known={[c.ref.k]:c.ref.t},segs=[];
 c.logs.forEach((l,li)=>{const a=l.e.findIndex(e=>e.type==='admin');(a<0?[l.e]:[l.e.slice(0,a),l.e.slice(a+1)]).forEach(es=>segs.push({li,es,off:null}))});
 // 1. 시계 맞추기
 const docs=c.seats.flatMap(s=>s.docs),one=li=>{const g=segs.filter(g=>g.li===li);return g.length===1&&g[0].off!==null?g[0].off:null};
 const guess=g=>{const e=g.es.find(e=>e.type==='event'&&known[e.k]!==undefined);if(e)return e.shown-known[e.k];
  for(const d of docs){if(d.type==='wit'&&d.li===g.li){const x=g.es.find(e=>e.id===d.eid);if(x)return x.shown-d.t}
   if(d.type==='diff'){if(d.a===g.li&&one(d.b)!==null)return one(d.b)+d.d;if(d.b===g.li&&one(d.a)!==null)return one(d.a)-d.d}}return null};
 for(let ch=true;ch;){ch=false;for(const g of segs)if(g.off===null){const o=guess(g);if(o===null)continue;g.off=o;ch=true;for(const x of g.es)if(x.type==='event'){const t=x.shown-g.off;if(known[x.k]!==undefined&&known[x.k]!==t)return bad('이벤트 모순');known[x.k]=t}}}
 if(segs.some(g=>g.off===null))return bad('맞출 수 없는 시계');
 const E=[];for(const g of segs)for(const e of g.es){const t=e.shown-g.off;E.push({...e,t,s:Math.floor((t-c.base)/10)})}
 // 2. 범행 시각
 const fr=E.filter(e=>e.type==='frame'),alive=Math.max(-1,...fr.filter(e=>e.v===1).map(e=>e.s)),dead=Math.min(99,...fr.filter(e=>e.v===2).map(e=>e.s));
 const lastP=Math.max(-1,...E.filter(e=>e.type==='pulse').map(e=>e.s)),none=Math.min(99,...E.filter(e=>e.type==='none').map(e=>e.s)),noise=E.filter(e=>e.type==='noise');
 const fake=dead<=lastP,lo=fake?alive:Math.max(alive,lastP),hi=fake?dead:Math.min(dead,none); // 쓰러진 뒤에도 뛰는 심장은 가짜
 if(lo<0||hi>NS-1)return bad('시각 불확실');
 const win=noise.filter(e=>e.s>=lo&&e.s<=hi),at=win.filter(e=>e.r===c.F),pick=at.length?at:win;if(pick.length!==1)return bad('소리 불확실');
 const T=pick[0].s,M=pick[0].r;
 if(M!==c.F&&!fr.some(e=>e.r===c.F&&e.s===T&&!e.v))return bad('현장 불확실');
 // 3. 알리바이: 몸(영상) > 물건(카드·휴대폰) > 말(진술)
 const obj=E.filter(e=>e.type==='card'||e.type==='phone');
 const valid=(p,s)=>{const f=fr.filter(e=>e.s===s&&e.who.includes(p));if(f.length)return f[0].r;const o=obj.filter(e=>e.p===p&&e.s===s);if(!o.length)return-1;
  if(o.some(e=>e.r!==o[0].r))return-2;if(fr.some(e=>e.s===s&&e.r===o[0].r&&!e.who.includes(p)))return-2;return o[0].r};
 const no=s=>c.P.filter(p=>{const r=valid(p,s);return r<0||r===M});
 const k=no(T);if(k.length!==1)return bad('범인 '+k.length+'명');const K=k[0];
 // 4. 흉기
 const seen=new Set();for(let s=0;s<T;s++){const r=valid(K,s);if(r>=0)seen.add(r)}
 const ws=c.weapons.map((w,i)=>i).filter(i=>c.weapons[i].w===c.wound&&c.weapons[i].r===c.residue&&seen.has(c.weapons[i].room));if(ws.length!==1)return bad('흉기 '+ws.length);
 // 5. 거짓말
 const li=c.say.filter(x=>x.p!==K).filter(x=>{const r=valid(x.p,x.s);return(r>=0&&r!==x.r)||(r<0&&fr.some(e=>e.s===x.s&&e.r===x.r&&!e.who.includes(x.p)))||(x.w>=0&&x.w!==K&&valid(x.w,x.s)>=0&&valid(x.w,x.s)!==x.r)}).map(x=>x.p);
 if(li.length!==1)return bad('거짓말 '+li.length);
 return{ok:true,T,win:[lo,hi],K,W:ws[0],liar:li[0],M,valid,E,near:[T-1,T+1].map(s=>no(s)),offs:segs.map(g=>g.off)};
}

function report(c){
 const n=p=>c.sus[p].name,r=i=>c.rooms[i].name,sl=s=>hhmm(c.base+s*10)+'대',g2=c.plan.find(x=>x==='E'||x==='F'),o=[];
 o.push(['🕰️ 시계 맞추기',`기준은 ${DATA.events[c.ref.k].name} ${hhmm(c.ref.t)}${c.wit.map(w=>`, ‘${w.h}’`).join('')}. `+c.logs.map(l=>`${l.title} ${l.off2!==null&&l.off2!==l.off?`${offTxt(l.off)}, 설정 변경 뒤에는 ${offTxt(l.off2)}`:offTxt(l.off)}`).join(' / ')]);
 if(g2==='E')o.push(['⌚ 가짜 사망 시각',`스마트워치에는 ${sl(c.T+1)}까지 심장 박동이 남았지만, ${sl(c.T+1)} ${r(c.M)} 영상에 피해자가 이미 쓰러져 있었다. 범인이 시계를 대신 차고 있던 것. 진짜 범행은 ${r(c.M)}에서 큰 소리가 난 ${sl(c.T)}다.`]);
 else o.push(['⌚ 범행 시각',`마지막 심장 박동과 ‘반응 없음’ 사이에, ${r(c.M)}에서 ‘쿵’ 소리가 난 ${sl(c.T)}.`]);
 if(g2==='F')o.push(['🚪 옮겨진 시신',`시신은 ${r(c.F)}에서 발견됐지만 범행 시각 ${r(c.F)} 영상에는 ${n(c.B2)}만 있고 시신은 없었다. 진짜 현장은 소리가 난 ${r(c.M)}다.`]);
 if(c.G.l)o.push(['🕰️ 조작된 시계',`${c.logs.find(l=>l.kind===c.G.l).title}의 시계가 도중에 ${Math.abs(c.G.d)}분 바뀌었다. 그대로 믿으면 ${n(c.K)}의 알리바이가 생기지만, 그 기록은 사실 ${sl(c.G.u)}의 것이다.`]);
 if(c.own.length){const w=c.own.map(k=>k==='card'?'출입카드':'휴대폰').join('와 ');o.push([(c.own[0]==='card'?'💳':'📱')+' 물건만 있던 방',`${n(c.K)}의 ${josa(w,'은','는')} 범행 시각 ${r(c.X)}에 있었지만, 같은 때 ${r(c.X)} 영상에 ${josa(n(c.K),'은','는')} 없었다. 알리바이를 만들려고 물건만 보낸 것이다.`])}
 if(c.stl)o.push(['🎭 뒤집어씌우기',`현장에 남은 것은 ${n(c.B)}의 ${c.stl==='card'?'출입카드':'휴대폰'} 기록이었지만, ${n(c.B)} 본인은 그때 ${r(c.loc[c.B][c.T])} 영상에 있었다. 누군가 훔쳐서 누명을 씌운 것이다.`]);
 o.push(['🔎 범인',`${sl(c.T)}에 다른 다섯… 모두의 위치가 확인되지만 ${n(c.K)}만 확인되지 않는다.`.replace('다른 다섯… 모두','나머지 '+(c.P.length-1)+'명')]);
 o.push(['🩸 도구',`${DATA.wounds[c.wound]}와 ${josa(DATA.residues[c.residue],'이','가')} 맞는 것 중, ${josa(n(c.K),'이','가')} 범행 전에 들른 ${r(c.weapons[c.W].room)}의 ${c.weapons[c.W].name}.`]);
 const L=c.say[c.liar];o.push(['🤥 거짓말',`${josa(n(c.liar),'은','는')} ${sl(L.s)}에 ${r(L.r)}에 있었다고 했지만 실제로는 ${r(c.loc[c.liar][L.s])}에 있었다. 이유: ${c.lieWhy}.`]);
 o.push(['💢 동기',c.motives[c.K]]);
 return o;
}
/* 질문별 힌트 두 단계. 방장과 모든 기기가 같은 문장을 만든다 */
function hintOf(c,q,k){const n=p=>c.sus[p].name,sl=s=>hhmm(c.base+s*10)+'대',inn=c.P.filter(p=>p!==c.K),oth=c.B>=0?c.B:inn[c.seed%inn.length],pair=(a,b)=>(c.seed%2?[a,b]:[b,a]).join(' 또는 ');
 if(q==='K'){const z=inn.filter(p=>p!==oth);return k===1?`${n(z[0])}${z[1]!==undefined&&c.P.length>4?', '+n(z[1]):''}: 범인이 아닙니다. 범행 시각에 다른 방에 있었습니다.`:`범인은 ${pair(n(c.K),n(oth))}입니다.`}
 if(q==='T')return k===1?(c.plan.includes('E')?'시계의 심장 박동은 끝까지 믿을 수 없습니다. 쓰러진 피해자가 찍힌 영상과 그 무렵의 ‘쿵’ 소리를 찾으세요.':c.plan.includes('F')?'시신이 발견된 방에서는 그 무렵 ‘쿵’ 소리가 나지 않았습니다. 다른 방의 소리를 찾으세요.':'마지막 심장 박동과 첫 ‘반응 없음’ 사이에, 시신이 발견된 방에서 난 ‘쿵’ 소리를 찾으세요.'):`범행은 ${hhmm(c.base+(c.T-1)*10)}부터 ${hhmm(c.base+(c.T+1)*10+9)} 사이에 일어났습니다.`;
 if(q==='W'){const m=c.weapons.filter(w=>w.w===c.wound&&w.r===c.residue);return k===1?`검시 보고와 맞는 도구는 ${m.map(w=>w.name).join(', ')}입니다.`:`범인은 범행 전에 ${c.rooms[c.weapons[c.W].room].name}에 들렀습니다.`}
 if(q==='L'){const o=inn.find(p=>p!==c.liar);return k===1?`거짓말한 사람은 ${pair(n(c.liar),n(o))}입니다.`:`${sl(c.say[c.liar].s)}의 기록과 진술을 비교하세요.`}
 return k===1?'비밀 수첩에서 범인의 옷차림, 카드 번호, 별명과 같은 줄을 찾으세요.':`동기는 ‘${c.motives[c.K]}’ 또는 ‘${c.motives[oth]}’입니다.`}
function offTxt(o){return o===0?'정확함':Math.abs(o)+'분 '+(o>0?'빠름':'느림')}
function answerOf(c,q){return{K:c.K,T:c.T,W:c.W,L:c.liar,Mo:c.K}[q]}
if(typeof module!=='undefined')module.exports={buildCase,levelOf,hintOf,solveCase,hhmm,answerOf,DATA,MOVES};
