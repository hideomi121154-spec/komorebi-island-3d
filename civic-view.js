(()=>{
'use strict';
const C=window.IslandCivic;
const money=n=>n.toLocaleString('ja-JP')+' G';
const signed=n=>(n>0?'+':'')+money(n);
function node(parent,tag,text,cls){
 const el=document.createElement(tag);
 if(cls)el.className=cls;
 if(text!=null)el.textContent=text;
 parent.append(el);return el;
}
function button(parent,label,click,cls=''){
 const el=node(parent,'button',label,cls);
 el.type='button';el.disabled=!click;
 if(click)el.onclick=click;
 return el;
}
function phase(s){
 return s.time<(Object.hasOwn(s.built,'road')?4:6)?'出勤中':s.time<19?'仕事中':s.time<22?'買い物へ':s.time<24?'買い物中':'帰宅中';
}
function tick(s){
 const put=(key,val)=>{
  const el=document.getElementById('civic-'+key);
  if(el&&el.textContent!==val)el.textContent=val;
 };
 put('clock','第'+(s.turn+1)+'期　'+phase(s)+'　納税まで '+Math.ceil(C.period-s.time)+'秒');
 if(s.site)put('work','工事中　あと '+Math.ceil(C.duration-s.site.time)+'秒');
 const progress=document.getElementById('civic-progress');
 if(progress)progress.value=s.site?s.site.time/C.duration:s.time/C.period;
}
function mount(root,s,actions){
 let tab='build';
 function draw(reset=false){
  const scroll=root.closest('.panel'),y=reset?0:scroll.scrollTop;
  root.replaceChildren();
  const page=node(root,'div',null,'civic');
  const q=C.quote(s);
  const cover=node(page,'div',null,'ci-cover');
  node(cover,'small').id='civic-clock';
  node(cover,'strong',money(s.fund));
  node(cover,'span','島の財源　／　人口 '+q.rows.length+'人　幸福度 '+q.happiness+'%');
  const stats=node(page,'div',null,'ci-stats');
  for(const [label,value] of [['税収',money(q.tax)],['維持・修繕',money(q.fee+q.repair)],['収支予想',signed(q.net)]]){
   const box=node(stats,'div');node(box,'small',label);node(box,'b',value);
  }
  const tabs=node(page,'nav');
  for(const [key,label] of [['build','公共事業'],['life','島民の暮らし'],['tax','財政・税率']]){
   button(tabs,label,()=>{tab=key;draw(true)}).setAttribute('aria-pressed',String(key===tab));
  }
  if(tab==='build'){
   const [chapter,story]=C.story(s);
   const letter=node(page,'section',null,'ci-letter');
   node(letter,'b',chapter);node(letter,'div',story);
   if(s.site)node(letter,'b').id='civic-work';
   const progress=node(letter,'progress');progress.setAttribute('aria-label',s.site?'工事の進捗':'次の納税まで');progress.max=1;progress.id='civic-progress';
   if(!s.site&&!Object.hasOwn(s.built,'road'))node(letter,'div','30秒ごとに納税。着工から18秒で完成します。');
   if(s.site)button(letter,'工事を見に行く',()=>actions.visit(C.byId(s.site.id)),'ci-main');
   const complete=p=>Object.hasOwn(s.built,p.id);
   for(const p of [...C.projects].sort((a,b)=>Number(complete(a))-Number(complete(b)))){
    const done=complete(p),building=s.site?.id===p.id;
    const card=node(page,'section',null,'ci-card');
    const top=node(card,'div',null,'ci-line');
    node(top,'b',p.name);node(top,'strong',done?'完成':building?'着工済':money(p.cost));
    node(card,'div',p.effect);
    const footer=node(card,'div',null,'ci-line');
    const age=done?(s.turn-s.built[p.id])%12:0;
    node(footer,'small','維持 '+money(p.fee)+'／期'+(done?' ・ 修繕まで'+(12-age)+'期':''));
    if(done)button(footer,'見に行く',()=>actions.visit(p));
    else if(!C.allowed(s,p))node(card,'small','先に完成させる工事　'+p.needs.filter(id=>!Object.hasOwn(s.built,id)).map(id=>C.byId(id).name).join('・'));
    else if(!s.site){
     const short=p.cost-s.fund;
     button(footer,short>0?'あと '+money(short):'着工する',short>0?null:()=>{
      if(C.order(s,p.id)){actions.save();draw(true)}
     },'ci-main');
    }
   }
  }else if(tab==='life'){
   node(page,'div','今期の給料から所得税と買い物代を引き、残りを貯金します。島での買い物が次の期の給料に反映されます。','ci-letter');
   for(const r of q.rows){
    const card=node(page,'section',null,'ci-card');
    const top=node(card,'div',null,'ci-line');
    node(top,'b',r.name+'　'+r.job);node(top,'strong','給料 '+money(r.wage));
    node(card,'div','納税 '+r.levy+'　買い物 '+r.spend+'　貯金 ＋'+r.save+' G');
    node(card,'small','貯金残高　'+money(s.savings[r.i]));
   }
  }else{
   const tax=node(page,'section',null,'ci-card');
   node(tax,'b','所得税率　'+s.rate+'%');
   const options=node(tax,'nav');
   for(const rate of C.rates)button(options,rate+'%',()=>{
    s.rate=rate;actions.save();draw();
   }).setAttribute('aria-pressed',String(rate===s.rate));
   node(tax,'div','今期の決算から適用。増税すると手取りと幸福度が下がり、島での買い物が減ります。');
   const report=node(page,'section',null,'ci-card');
   node(report,'b','第'+(s.turn+1)+'期の見込み');
   const line=(label,value)=>{
    const row=node(report,'div',null,'ci-line');node(row,'span',label);node(row,'strong',value);
   };
   line('島内の買い物',money(q.spent));line('前期の消費による昇給','+'+s.demand+'%');
   line('所得税',signed(q.tax));line('維持費',signed(-q.fee));line('修繕費',signed(-q.repair));
   if(s.last){
    node(report,'b','前期の実績');line('税収',money(s.last.tax));line('維持・修繕費',money(s.last.fee+s.last.repair));line('島内の買い物',money(s.last.spent));
   }
   node(page,'div','屋外の散策中・島長室で30秒ごとに決算。建設費は着工時に一括で支払い、完成後は毎期の維持費と12期ごとに維持費2期分の修繕費がかかります。島長個人のコインは使いません。','ci-letter');
  }
  tick(s);scroll.scrollTop=y;
 }
 draw(true);return draw;
}
window.CivicView={mount,tick};
})();
