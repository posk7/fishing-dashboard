// Fixed UTC data. Run UI assertions in UTC.
const t = Date.parse;
const trips = [
 ['a','2024-01-31T23:00Z',2,'Озеро','С лодки',2],
 ['b','2024-01-12T10:00Z',1,'Озеро','С берега',-2],
 ['c','2024-01-15T10:00Z',0.5,'Озеро 2','С берега',0],
 ['d','2024-01-27T10:00Z',null,'Река',null,null],
 ['e','2023-12-20T08:00Z',1,'Река','С лодки',1],
 ['f','2024-01-18T10:00Z',null,'Река','С лодки',1]
].map(([id,date,h,location,platform,d3])=>({id,location,platform,status:id==='f'?'active':'finished',
 startTime:t(date),endTime:h?t(date)+h*3600000:null,weather:{pressure:1000,d3}}));
const catches=[
 ['a',15,2,'Щука','A'],['a',75,0,'Щука','B'],['c',10,1,'Окунь','A'],
 ['d',20,3,'Щука','A'],['e',5,1,'Окунь','B'],['f',5,12,'Щука','A']
].map(([tripId,m,weight,species,model],i)=>({id:'c'+i,tripId,time:trips.find(x=>x.id===tripId).startTime+m*60000,
 weight,species,model,lureType:'Воблер',color:'Белый',colorCategory:'Натуралка'}));
module.exports={trips,catches};
