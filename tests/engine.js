// 사건 생성기 대량 검증: node tests/engine.js [단계·인원별 사건 수]
const fs=require('fs'),vm=require('vm'),p=__dirname+'/../src/';
const ctx={module:{exports:{}},Math,console};vm.createContext(ctx);vm.runInContext(fs.readFileSync(p+'data.js','utf8')+fs.readFileSync(p+'engine.js','utf8'),ctx);const{buildCase,solveCase}=ctx.module.exports;
const N=+process.argv[2]||300;let bad=0;const all=new Set();
for(const d of [1,2,3,4,6,8,11,14,30])for(const n of [3,4,5]){let max=0,ms=0,sum=0,trap=0,cnt=0,comb={},ld=[];
 for(let i=0;i<N;i++){const t=Date.now();let c;try{c=buildCase(i*37+5,n,d)}catch(e){bad++;console.log(e.message);continue}
  const dt=Date.now()-t;ms=Math.max(ms,dt);max=Math.max(max,c.tries);sum+=c.tries;comb[c.plan.join('')]=(comb[c.plan.join('')]||0)+1;cnt++;
  const v=solveCase(c);if(!v.ok||v.K!==c.K)bad++;
  if(v.near.some(x=>x.length===1&&x[0]!==c.K))trap++;
  if(i<20&&JSON.stringify(buildCase(i*37+5,n,d))!==JSON.stringify(c)){bad++;console.log('재현 실패')}
  for(const s of c.seats)if(!s.logs.length||!s.docs.length){bad++;console.log('빈 좌석')}
  ld.push(...c.seats.map(s=>s.docs.length));
 }
 console.log(`${d}단계 ${n}인: ${cnt}건, 평균 ${(sum/cnt).toFixed(1)}회(최대 ${max}) 최대 ${ms}ms, 시각 함정 ${trap}, 자료 ${Math.min(...ld)}~${Math.max(...ld)}`,'계획 '+Object.keys(comb).length+'종');Object.keys(comb).forEach(k=>all.add(k))}
console.log('서로 다른 범인의 계획',all.size,'종');
console.log(bad?'실패 '+bad:'모두 통과');process.exit(bad?1:0);
