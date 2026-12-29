/* 방장 기기가 진행 상태(S)를 관리하고, 나머지 기기는 명령만 보냅니다. */
const PFX='tls1-',VER=6; // VER: 기기끼리 같은 판의 게임인지 확인. 규칙이나 생성기를 바꾸면 올릴 것
const LS={g(k,d){try{const v=localStorage.getItem('tls-'+k);return v===null?d:JSON.parse(v)}catch(_){return d}},s(k,v){try{localStorage.setItem('tls-'+k,JSON.stringify(v))}catch(_){}},d(k){try{localStorage.removeItem('tls-'+k)}catch(_){}}};
const NET={mode:'',peer:null,conn:null,conns:new Map(),code:'',me:-1,rx:0,down:false,gen:0};
let S=null,RXAT=0; // S: 공유 상태, RXAT: S.el을 받은 내 기기 시각
const TOKEN=(()=>{let t=null;try{t=sessionStorage.getItem('tls-tok')}catch(_){}if(!t)t=LS.g('tok',null);if(!t)t=Math.random().toString(36).slice(2)+Date.now().toString(36);LS.s('tok',t);try{sessionStorage.setItem('tls-tok',t)}catch(_){}return t})();
function popt(){const q=new URLSearchParams(location.search),o={debug:0};if(q.get('peerhost')){o.host=q.get('peerhost');o.port=+(q.get('peerport')||9000);o.path='/';o.secure=false}return o}

const BASEMIN=[35,40,45],TM=[1.5,1,.75,0],TMN=['여유','기본','긴박','무제한'],DN=['쉬움','보통','어려움','무한 수사'],FLV=[1,4,8];
/* 대기실 '사건 설정'. [값, 표시] 목록에 있는 값만 허용한다. d는 기본값 */
const CFG={
 rl:{n:'자료 공개 시간',d:1,o:[[0,'처음부터'],[.5,'빠르게'],[1,'기본'],[1.5,'늦게']]},
 lab:{n:'감식반 소견 (속임수 힌트)',d:1,o:[[1,'받기'],[0,'받지 않기']]},
 tw:{n:'돌발 상황',d:2,o:[[0,'끄기'],[1,'적게'],[2,'기본'],[3,'많이']]},
 tr:{n:'추리 기회',d:2,o:[[1,'1번'],[2,'2번'],[3,'3번'],[5,'5번']]},
 wr:{n:'오답 벌점',d:3,o:[[0,'없음'],[1,'1분'],[3,'3분'],[5,'5분']]},
 rc:{n:'기록 복원 비용',d:1,o:[[0,'없음'],[1,'1분'],[2,'2분'],[3,'3분']]},
 cc:{n:'시계 감정 비용',d:2,o:[[0,'없음'],[1,'1분'],[2,'2분'],[4,'4분']]},
 hc:{n:'힌트 비용',d:2,o:[[0,'없음'],[1,'1분'],[2,'2분'],[3,'3분']]},
 rv:{n:'오답 안내',d:1,o:[[1,'틀린 질문까지'],[0,'맞힌 개수만']]},
 et:{n:'공통 시각표',d:0,o:[[0,'쓰지 않기'],[1,'쓰기']]}};
const cfDef=()=>Object.fromEntries(Object.entries(CFG).map(([k,c])=>[k,c.d]));
const cfOk=c=>{const r=cfDef();for(const k in r)if(c&&CFG[k].o.some(o=>o[0]===c[k]))r[k]=c[k];return r};
const saveCf=()=>LS.s('cfg',{diff:S.diff,tm:S.tm,cf:S.cf});
/* 자료가 도착하는 시각(ms). 제한 시간이 짧아도 쓸 틈이 남도록 상한을 둔다 */
function dueOf(at,o){const T=o.ref,r=o.cf.rl;if(!at||!r)return 0;return at<0?Math.min(.75*T*r,.9*T):Math.min(at*1000*r,(r>1?.9:.7)*T)}
function newState(code,name){const a=LS.g('lv',{al:1,st:0}),g=LS.g('cfg',{}),pk=(v,n,d)=>Number.isInteger(v)&&v>=0&&v<n?v:d;return{cf:cfOk(g.cf),v:VER,code,phase:'lobby',seats:[{name,tok:TOKEN,on:true}],diff:pk(g.diff,4,3),al:a.al,st:a.st,lv:1,tm:pk(g.tm,4,1),seed:rndSeed(),fixed:false,rev:1,games:0}}
const rndSeed=()=>1+Math.floor(Math.random()*999999);
const elapsed=()=>S.el+(S.run?Date.now()-RXAT:0);
const remain=()=>S.limit-elapsed()-S.spent;

/* ---- 규칙(방장에서만 실행) ---- */
function hostElapse(){const now=Date.now();if(S.run)S.el+=now-RXAT;RXAT=now}
function apply(seat,m){
 hostElapse();const lob=S.phase==='lobby',play=S.phase==='play',host=seat===0||S.solo;
 switch(m.t){
 case'set':if(!host||!lob)return;if('diff'in m)S.diff=m.diff;if('tm'in m)S.tm=m.tm;if(m.cf)S.cf=cfOk({...S.cf,...m.cf});if(m.reset){S.cf=cfDef();S.tm=1}saveCf();if('al'in m){S.al=Math.max(1,m.al);S.st=0;saveLv()}if('seed'in m){S.seed=m.seed;S.fixed=true}break;
 case'kick':if(!host||!lob||!m.i)return;{const s=S.seats[m.i];if(!s)return;S.seats.splice(m.i,1);for(const[c,t]of NET.conns)if(t===s.tok){try{c.send({t:'kicked'})}catch(_){}}}break;
 case'open':if(!host||!lob)return;{const n=S.solo?4:S.seats.length;if(n<3||n>5)return;S.n=n;S.lv=lvNow();S.ix=null;S.phase='brief';S.ready=[];S.board={};S.cross={};S.ans={};S.res={};S.app={};S.evt={};S.hint={};S.bad=[];S.games++;S.tries=S.cf.tr;S.spent=0;S.el=0;S.run=false;S.pause=false;S.feed=[];S.stat=S.seats.map(()=>({r:0,b:0}));if(S.solo)S.stat=[0,1,2,3].map(()=>({r:0,b:0}));
  S.base=baseMs(S.lv,n);S.limit=S.tm===3?1e12:S.base*TM[S.tm];S.ref=S.tm===3?S.base:S.limit;S.wrong=0;planTwists()}break;
 case'ready':if(S.phase!=='brief')return;if(!S.ready.includes(seat))S.ready.push(seat);if(S.solo||S.ready.length>=S.n||m.force&&host){S.phase='play';S.run=true}break;
 case'pause':if(!play)return;S.pause=!S.pause;S.run=!S.pause;S.pby=seat;break;
 case'restore':if(!play||S.pause)return;{const k=m.id,li=+k.split('-')[0],c=theCase();if(S.res[k]||c.logs[li].seat!==seat)return;S.res[k]=1;S.spent+=S.cf.rc*60000;S.stat[seat].r++;feed(seat,'손상된 기록을 복원했습니다',-S.cf.rc)}break;
 case'clock':if(!play||S.pause)return;{const c=theCase();if(S.app[m.li]||c.logs[m.li].seat!==seat)return;S.app[m.li]=1;S.spent+=S.cf.cc*60000;S.stat[seat].r+=2;feed(seat,c.logs[m.li].title+' 시계를 감정했습니다',-S.cf.cc)}break;
 case'mark':if(!play)return;for(const x of m.l){if(x.r===null)delete S.board[x.id];else{const n=String(x.n||'').trim().slice(0,40);if(x.k==='memo'&&!n)continue;if(!S.board[x.id])S.stat[seat].b++;S.board[x.id]={s:x.s,p:x.p,r:x.r,k:x.k,by:seat,...(n?{n}:{})}}}break;
 case'cross':if(!play)return;S.cross[m.k]=((S.cross[m.k]||0)+1)%2;break;
 case'ans':if(!play)return;{const nq=theCase().seats[seat].q.length;if(m.a){if(m.a.length!==nq||m.a.some(x=>typeof x!=='number'))return;S.ans[seat]=m.a}else delete S.ans[seat];
  if(Object.keys(S.ans).length===S.n){S.phase='verdict';S.run=false;const c=theCase();let ok=0,tot=0;S.bad=[];c.seats.forEach((s,i)=>s.q.forEach((q,j)=>{tot++;if(S.ans[i][j]===answerOf(c,q))ok++;else if(S.cf.rv)S.bad.push(q)}));S.ok=ok;S.tot=tot;S.tries--;S.vid=(S.vid||0)+1;
   const win=ok===tot;if(!win)S.wrong++;if(win)S.left=Math.max(0,remain());S.out=win?'win':S.tries?'retry':'lose';clearTimeout(apply.to);apply.to=setTimeout(afterVerdict,verdictMs())}}break;
 case'evt':if(!play||!S.cf.et||!Array.isArray(m.l))return;for(const x of m.l)if(DATA.events[x.k]&&Number.isFinite(x.t))S.evt[x.k+'/'+m.src]={k:x.k,t:x.t,by:seat};break; // 공통 시각표
 case'hint':if(!play||S.pause||!QN[m.q]||(S.hint[m.q]||0)>1)return;S.hint[m.q]=(S.hint[m.q]||0)+1;S.spent+=S.cf.hc*60000;feed(seat,'본부 힌트를 받았습니다',-S.cf.hc);break;
 case'cont':if(!host||S.phase!=='end'||S.out!=='lose')return;S.phase='play';S.run=true;S.pause=false;S.tries=1;S.ans={};S.out='';S.why='';S.wrong=Math.max(1,S.wrong);if(S.diff===3&&S.pal){S.al=S.pal;S.st=S.pst;saveLv()}if(S.tm!==3&&remain()<600000)S.limit+=600000-remain();break;
 case'giveup':if(!host||!play)return;finish('lose','give');break;
 case'broke':if(!play||!S.ix)return;S.ix=null;feed(seat,'돌발 상황을 지키지 못했습니다. 보너스 없음',0);break;
 case'again':if(!host||S.phase!=='end'&&!m.force)return;S.phase='lobby';S.run=false;S.seed=rndSeed();S.fixed=false;S.out='';S.why='';break;
 default:return}
 push()}
const verdictMs=()=>3200+S.tot*900+2600;
function afterVerdict(){if(!S||S.phase!=='verdict'||!isHost())return;RXAT=Date.now();if(S.out==='retry'){S.phase='play';S.run=true;S.spent+=S.cf.wr*60000;S.ans={}}else{finish(S.out,'ans')}push()}
const baseMs=(lv,n)=>(BASEMIN[levelOf(lv).tier]+(n===3?4:0))*60000*levelOf(lv).time;
const lvNow=()=>S.diff===3?S.al:FLV[S.diff];
const saveLv=()=>LS.s('lv',{al:S.al,st:S.st});
function rank(){return S.wrong?'B':S.tm===3||S.left/S.limit>=.3?'S':'A'}
function finish(out,why){S.phase='end';S.out=out;S.why=why;S.run=false;S.ix=null;if(S.diff===3){S.pal=S.al;S.pst=S.st;if(out==='win'){S.al+=S.tm!==3&&rank()==='S'?2:1;S.st++}else{S.al=Math.max(1,S.al-1);S.st=0}saveLv()}}
/* 돌발 상황: 푸는 방법이 아니라 말하는 방법을 잠깐 바꾼다 */
function planTwists(){S.tws=[];const w=S.cf.tw;if(!w||S.solo||(S.lv<3&&w<3))return;const T=S.ref,k=Math.max(1,(levelOf(S.lv).tier?2:1)+w-2),pool=TWISTS.map((_,i)=>i).filter(i=>!(S.ltw||[]).includes(i));
 for(let i=0;i<k;i++){const t=pool.splice(Math.floor(Math.random()*pool.length),1)[0];S.tws.push({t,at:T*(k>1?.25+.4*i/(k-1)+Math.random()*.08:.4+Math.random()*.08),who:Math.floor(Math.random()*S.n)})}S.ltw=S.tws.map(x=>x.t)}
setInterval(()=>{if(!S||!isHost()||S.phase!=='play'||!S.run)return;hostElapse();
 if(S.ix&&S.el>=S.ix.end){S.ix=null;S.spent-=60000;feed(-1,'돌발 상황을 끝까지 지켰습니다',1);push()}
 else if(!S.ix&&S.tws&&S.tws.length&&S.el>=S.tws[0].at){const x=S.tws.shift();S.ix={t:x.t,who:x.who,end:S.el+TWISTS[x.t].sec*1000};push()}},700);
function feed(seat,txt,min){S.feed.push({id:(S.fid=(S.fid||0)+1),seat,txt,min});if(S.feed.length>12)S.feed.shift()}
const isHost=()=>NET.mode==='host'||NET.mode==='solo';
function push(tick){if(!tick)S.rev++;if(NET.mode==='host'){LS.s('host',{S:{...S,at:Date.now()},tok:TOKEN,at:Date.now()});for(const c of NET.conns.keys())sendTo(c)}if(NET.mode==='solo')LS.s('solo',{S:{...S,at:Date.now()},at:Date.now()});onState(tick)}
function sendTo(c){const tok=NET.conns.get(c),me=S.seats.findIndex(s=>s.tok===tok);try{c.send({t:'st',S:{...S,seats:S.seats.map(s=>({name:s.name,on:s.on}))},me})}catch(_){}}
function op(m){if(!S)return;if(isHost())apply(NET.me,m);else if(NET.conn&&NET.conn.open)try{NET.conn.send({t:'op',m})}catch(_){}}

/* ---- 연결 ---- */
function bindHost(peer){peer.on('connection',c=>{
 c.on('data',m=>{if(!S||NET.mode!=='host'||NET.peer!==peer)return;
  if(m.t==='hi'){if(m.v!==VER)return c.send({t:'no',why:'게임이 새 버전으로 바뀌었습니다. 모든 기기에서 새로고침해 주세요.'});let i=S.seats.findIndex(s=>s.tok===m.tok);const nm=String(m.name||'수사관').slice(0,8);
   if(i<0){if(S.phase==='lobby'){if(S.seats.length>=5)return c.send({t:'no',why:'방이 가득 찼습니다 (최대 5명).'});S.seats.push({name:nm,tok:m.tok,on:true});i=S.seats.length-1}
    else{i=S.seats.findIndex((s,k)=>k&&!s.on);if(i<0)return c.send({t:'no',why:'이미 수사가 진행 중입니다.'});S.seats[i].tok=m.tok;S.seats[i].name=nm}}
   for(const[o,t]of NET.conns)if(t===m.tok&&o!==c){NET.conns.delete(o);try{o.close()}catch(_){}}
   NET.conns.set(c,m.tok);S.seats[i].on=true;S.seats[i].rx=Date.now();hostElapse();push();return}
  const tok=NET.conns.get(c),i=S.seats.findIndex(s=>s.tok===tok);if(i<0)return;S.seats[i].rx=Date.now();if(!S.seats[i].on){S.seats[i].on=true;push()}
  if(m.t==='op'&&m.m)apply(i,m.m)});
 const gone=()=>{const tok=NET.conns.get(c);if(!NET.conns.delete(c)||!S)return;const s=S.seats.find(s=>s.tok===tok);if(s&&![...NET.conns.values()].includes(tok)){s.on=false;hostElapse();push()}};
 c.on('close',gone);c.on('error',gone)})}
function openHost(name){return new Promise((res,rej)=>{let n=0;const g=++NET.gen;const go=()=>{const code=String(1000+Math.floor(Math.random()*9000)),p=new Peer(PFX+code,{...popt(),token:TOKEN});let done=false;
 const to=setTimeout(()=>{if(!done){done=true;p.destroy();rej('연결 서버가 응답하지 않습니다. 인터넷 연결을 확인하세요.')}},12000);
 p.on('open',()=>{if(done)return;done=true;clearTimeout(to);if(g!==NET.gen)return p.destroy();NET.peer=p;NET.code=code;NET.mode='host';NET.me=0;NET.conns.clear();S=newState(code,name);RXAT=Date.now();bindHost(p);res()});
 p.on('error',e=>{if(done)return;done=true;clearTimeout(to);p.destroy();if(e.type==='unavailable-id'&&n++<8)go();else rej('방을 만들지 못했습니다. 인터넷 연결을 확인하세요.')})};go()})}
function rehost(){const g=NET.gen,p=new Peer(PFX+NET.code,{...popt(),token:TOKEN});NET.peer=p;bindHost(p);p.on('error',e=>{if(g!==NET.gen||NET.peer!==p)return;if(['unavailable-id','network','server-error','socket-error','socket-closed'].includes(e.type)&&!p.open){try{p.destroy()}catch(_){}setTimeout(()=>{if(g===NET.gen&&NET.peer===p)rehost()},2500)}})}
function resumeHost(o){NET.gen++;S=o.S;NET.mode='host';NET.me=0;NET.code=S.code;S.seats.forEach((s,i)=>s.on=i===0);if(S.run&&S.at)S.el+=0;RXAT=Date.now();NET.conns.clear();rehost();if(S.phase==='verdict')setTimeout(afterVerdict,1500);push()}
function join(code,name){NET.gen++;NET.mode='client';NET.code=code;NET.name=name;LS.s('join',{code,name,at:Date.now()});return dial(true)}
function dial(first){const g=NET.gen;try{NET.peer&&NET.peer.destroy()}catch(_){}
 return new Promise((res,rej)=>{const p=new Peer(popt());NET.peer=p;let ok=false,end=false;const fail=why=>{if(ok||end||g!==NET.gen)return;end=true;clearTimeout(to);try{p.destroy()}catch(_){}if(first){NET.mode='';rej(why)}else setTimeout(()=>{if(g===NET.gen&&NET.down)dial(false)},2000)};
  const to=setTimeout(()=>fail('방에 연결하지 못했습니다. 방 번호와 인터넷 연결을 확인하세요.'),first?14000:9000);
  p.on('error',e=>fail(e.type==='peer-unavailable'?'그 번호의 방이 없습니다.':'연결에 실패했습니다. 인터넷 연결을 확인하세요.'));
  p.on('open',()=>{const c=p.connect(PFX+NET.code,{reliable:true});NET.conn=c;c.on('open',()=>c.send({t:'hi',v:VER,tok:TOKEN,name:NET.name}));
   c.on('data',m=>{if(g!==NET.gen||NET.conn!==c)return;NET.rx=Date.now();
    if(m.t==='st'){if(m.me<0)return;const old=S;S=m.S;NET.me=m.me;RXAT=Date.now();const was=NET.down;NET.down=false;if(!ok){ok=true;clearTimeout(to);res()}onState(!was&&old&&old.rev===S.rev)}
    else if(m.t==='no'){if(first)fail(m.why);else leave(m.why)}else if(m.t==='kicked')leave('방장이 방에서 내보냈습니다.')});
   const dn=()=>{if(g===NET.gen&&NET.conn===c&&ok)lost()};c.on('close',dn);c.on('error',dn)})})}
function lost(){if(NET.down||NET.mode!=='client')return;NET.down=true;onState();dial(false)}
function leave(why){NET.gen++;if(NET.mode==='client')LS.d('join');if(NET.mode==='host')LS.d('host');if(NET.mode==='solo')LS.d('solo');for(const c of NET.conns.keys())try{c.close()}catch(_){}NET.conns.clear();try{NET.peer&&NET.peer.destroy()}catch(_){}NET.peer=NET.conn=null;NET.mode='';NET.down=false;S=null;wake();UI.view='home';render();if(why)toast(why)}
setInterval(()=>{if(!S)return;const now=Date.now();
 if(isHost()){hostElapse();if(S.phase==='play'&&remain()<=0){finish('lose','time');return push()}
  if(NET.mode==='host'){let ch=false;S.seats.forEach((s,i)=>{if(i&&s.on&&s.rx&&now-s.rx>11000){s.on=false;ch=true}});push(!ch);const p=NET.peer;if(p){if(p.destroyed)rehost();else if(p.disconnected)try{p.reconnect()}catch(_){}}}
 }else if(NET.mode==='client'&&!NET.down){if(now-NET.rx>10000)lost();else if(NET.conn&&NET.conn.open)try{NET.conn.send({t:'ping'})}catch(_){}}},2500);
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'){WL=null;wake();if(S&&isHost()){S.seats.forEach(s=>{if(s.rx)s.rx=Date.now()})}}});
let WL=null,WB=false;
function wake(){try{if(!DEVS.wake||!S){if(WL){WL.release().catch(()=>{});WL=null}return}if(WL||WB||!navigator.wakeLock)return;WB=true;navigator.wakeLock.request('screen').then(l=>{WB=false;WL=l;l.addEventListener('release',()=>{if(WL===l)WL=null});if(!DEVS.wake||!S)wake()},()=>{WB=false})}catch(_){WB=false}}
let CASE=null,CK='';
function theCase(){const k=S.seed+'/'+S.n+'/'+S.lv;if(k!==CK){CASE=buildCase(S.seed,S.n,S.lv);CK=k}return CASE}
