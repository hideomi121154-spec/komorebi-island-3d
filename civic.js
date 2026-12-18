// Municipal accounts are independent of the player's coins and JST calendar.
(function(root){
'use strict';
const period=30, duration=18, rates=[5,10,15,20];
const projects=[
 {id:'road',name:'広場通りの舗装',cost:80,fee:3,x:0,z:1.8,needs:[],
  effect:'通勤が短くなり、全員の基本給が10%増える。舗装路では島長も速く歩ける。'},
 {id:'water',name:'北の給水塔',cost:135,fee:4,x:-11,z:-18,needs:['road'],
  effect:'安定した水で農家と花屋の基本給が35%増える。幸福度＋5。'},
 {id:'power',name:'太陽光発電所',cost:150,fee:4,x:-3,z:-18,needs:['road'],
  effect:'冷蔵庫と工具が使える。漁師・大工・商店の基本給が35%増える。'},
 {id:'clinic',name:'海風診療所',cost:185,fee:5,x:-15,z:-23,needs:['water'],
  effect:'看護師のナギが移住。人口＋1、幸福度＋10。'},
 {id:'school',name:'みなと分校',cost:210,fee:5,x:1,z:-23,needs:['power'],
  effect:'職業講座が始まり、全員の基本給が15%増える。幸福度＋5。'},
 {id:'port',name:'北浜の埋め立てと新港',cost:330,fee:7,x:-7,z:-33,needs:['clinic','school'],
  effect:'北浜に歩ける新しい土地と荷揚げ場が完成。港のソラが移住し、全員の基本給が20%増える。'}
];
const byId=id=>projects.find(p=>p.id===id);
const people=[
 ['ハナ','花屋',100],['カイ','配達員',120],['アオ','農家',130],['ゲン','漁師',140],
 ['タク','大工',150],['スミレ','庭師',100],['コウ','商店主',130],
 ['ナギ','看護師',160,'clinic'],['ソラ','港湾作業員',160,'port']
];
const active=(s,i)=>!people[i][3]||Object.hasOwn(s.built,people[i][3]);
const integer=(v,max=1e12)=>Number.isSafeInteger(v)&&v>=0&&v<=max?v:0;
const fraction=(v,max)=>Number.isFinite(v)&&v>=0&&v<max?v:0;
const allowed=(s,p)=>!Object.hasOwn(s.built,p.id)&&p.needs.every(id=>Object.hasOwn(s.built,id));
function restore(raw){
 const r=raw?.version===1?raw:{};
 const s={version:1,turn:integer(r.turn,1e9),time:fraction(r.time,period),fund:integer(r.fund),
  rate:rates.includes(r.rate)?r.rate:10,built:{},site:null,
  savings:people.map((_,i)=>integer(r.savings?.[i])),demand:integer(r.demand,15),last:null};
 for(const p of projects){
  const start=r.built?.[p.id];
  if(Number.isInteger(start)&&start>=0&&start<=s.turn&&allowed(s,p))s.built[p.id]=start;
 }
 const site=byId(r.site?.id);
 if(site&&allowed(s,site))s.site={id:site.id,time:fraction(r.site.time,duration)};
 if(s.turn&&r.last)s.last={tax:integer(r.last.tax),fee:integer(r.last.fee),repair:integer(r.last.repair),spent:integer(r.last.spent)};
 return s;
}
function quote(s){
 const has=id=>Object.hasOwn(s.built,id);
 const happiness=Math.min(100,90-2*s.rate+5*has('water')+10*has('clinic')+5*has('school'));
 const rows=[];
 let tax=0,spent=0,fee=0,repair=0;
 people.forEach(([name,job,base],i)=>{
  if(!active(s,i))return;
  const boost=10*has('road')+15*has('school')+20*has('port')+s.demand+
   (has('water')&&[0,2].includes(i)?35:0)+(has('power')&&[3,4,6].includes(i)?35:0);
  const wage=Math.round(base*(100+boost)/100);
  const levy=Math.floor(wage*s.rate/100);
  const spend=Math.floor((wage-levy)*happiness/125);
  tax+=levy;spent+=spend;
  rows.push({i,name,job,wage,levy,spend,save:wage-levy-spend});
 });
 for(const p of projects)if(has(p.id)){
  fee+=p.fee;
  if((s.turn+1-s.built[p.id])%12===0)repair+=2*p.fee;
 }
 return {rows,happiness,tax,spent,fee,repair,net:tax-fee-repair};
}
function order(s,id){
 const p=byId(id);
 if(!p||s.site||!allowed(s,p)||s.fund<p.cost)return false;
 s.fund-=p.cost;
 s.site={id,time:0};
 return true;
}
// Settle chronologically, including when a building opens exactly at payday.
function advance(s,seconds){
 const events={completed:null,paid:false};
 if(!Number.isFinite(seconds)||seconds<=0)return events;
 while(seconds>0){
  const dt=Math.min(seconds,period-s.time,s.site?duration-s.site.time:Infinity);
  seconds-=dt;s.time+=dt;
  if(s.site){
   s.site.time+=dt;
   if(s.site.time>=duration){
    events.completed=s.site.id;
    s.built[s.site.id]=s.turn;
    s.site=null;
   }
  }
  if(s.time>=period){
   const {rows,tax,spent,fee,repair,net}=quote(s);
   s.time=0;s.turn++;s.fund+=net;
   for(const r of rows)s.savings[r.i]+=r.save;
   s.last={tax,spent,fee,repair};
   s.demand=Math.min(15,Math.floor(spent/rows.length/5));
   events.paid=true;
  }
 }
 return events;
}
function story(s){
 const built=id=>Object.hasOwn(s.built,id);
 if(s.site)return ['工事日誌',byId(s.site.id).name+'を施工中。タク「島長、現場にも寄っていってよ！」'];
 if(!built('road'))return ['第1章　泥だらけの配達員','カイ「島長、また荷車がぬかるみにはまったよ。みんなの税金で、まず噴水までの道を直せないかな？」'];
 if(!built('water')&&!built('power'))return ['第2章　最初の分かれ道','カイ「今日は一度も荷物を落とさなかった！」次は畑に水を引くか、漁師の冷蔵庫に電気を通すか。'];
 if(built('port'))return ['終章　北浜の朝','新港に最初の船が着いた。ソラ「この島で働きたくて来ました！」カイの荷車が、九人分の朝ごはんを運んでいく。'];
 if(built('school')&&built('clinic'))return ['第4章　海の向こうから','卒業生のソラから手紙が届いた。「北浜に船が着けるなら、島に戻って働きたい」'];
 if(built('clinic')||built('school'))return ['第3章　帰ってこられる島',built('clinic')?'ナギ「診療所に明かりが灯ったね。今度は、子どもたちが島で学べるようにしたいな」':'コウ「分校で帳簿のつけ方を習ったよ。あとは島で診てもらえる場所がほしいな」'];
 return ['第2章　北の丘へ',built('water')?'アオ「もう水を運ばなくていいんだ。北の丘に診療所を建てたら、ナギも戻ってくるよ」':'ゲン「魚を冷やせるようになったよ。発電所のそばに分校を建てるのはどうだい？」'];
}
root.IslandCivic={period,duration,rates,projects,people,byId,active,allowed,restore,quote,order,advance,story};
})(typeof window==='undefined'?globalThis:window);
