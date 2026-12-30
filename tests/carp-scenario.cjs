const start=Date.UTC(2025,5,1,20), h=3600000;
const setup=(name,bait,gear)=>({name,bait,distance:80,depth:3,gear});
const a=setup('Левое','Бойл'),b=setup('Правое','Кукуруза');
const event=(kind,t,rod,extra={})=>({kind,rod,time:start+t*h,...extra});
const first={id:'a',place:'Озеро',start,end:start+6*h,rods:[a,b],events:[
 event('cast',0,0,{setup:a}),event('cast',0,1,{setup:b}),event('miss',.5,0),
 event('fish',1,0,{weight:10,species:'Карп'}),event('cast',1,0,{setup:a}),
 event('cast',2,1,{setup:b}),event('lost',3,0),event('feed',2,null,{kg:1.2,mix:'Зерно'}),
 event('fish',4,1,{weight:0,species:'Амур'}),event('cast',4,0,{setup:a}),event('stop',5,0)]};
const second={id:'b',place:'Река',start:start+24*h,end:start+26*h,rods:[b],events:[event('cast',24,0,{setup:b})]};
module.exports={first,second,event,h,start,a,b};
