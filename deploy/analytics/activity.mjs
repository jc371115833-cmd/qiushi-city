import {DatabaseSync} from 'node:sqlite'

const day=86400
const localDay=t=>Math.floor((t+8*3600)/day)
const uuid=v=>typeof v==='string'&&/^[\da-f]{8}-[\da-f]{4}-4[\da-f]{3}-[89ab][\da-f]{3}-[\da-f]{12}$/.test(v)
const number=n=>Number.isSafeInteger(n)&&n>=0&&n<1e8
// PlayStats advances the clock by at most 30 seconds per report.
const maxStep=30

// Existing clients, labels and rows without a region always mean Yuquan.
const legacy='yuquan'
export function areaLabels(labels,area=legacy){
  if(typeof area!=='string')return
  if(labels.areas)return Object.hasOwn(labels.areas,area)?labels.areas[area]:undefined
  if(area===legacy)return {...labels,name:'玉泉',path:'/'}
}

export function valid(body,labels){
  if(!body||!uuid(body.visitor)||!uuid(body.page))return false
  const {event,play,job,attempt,place,seq,seconds}=body
  const region=areaLabels(labels,body.area)
  if(!region)return false
  const size=Object.keys(body).length-Number(Object.hasOwn(body,'area'))
  if(event==='view')return size===3
  if(typeof event==='string'&&/^workshop_(open|detail|start|success|error|enable|disable|uninstall)$/.test(event))return size===3
  if(!uuid(play))return false
  if(event==='place')return size===5&&number(place)&&place<region.places.length
  if(['job_start','job_win','job_loss','job_abort'].includes(event)){
    return size===6&&uuid(attempt)&&typeof job==='string'&&Object.hasOwn(region.jobs,job)
  }
  if(size!==6||!number(seq)||!number(seconds))return false
  if(event==='enter')return seq===1&&seconds===0
  return ['pause','exit','beat'].includes(event)&&seq>1&&seconds<=maxStep*(seq-1)
}

// No IPs, raw user agents, URLs, or game saves in this database.
export function activity(file,labels){
  const db=new DatabaseSync(file)
  db.exec('PRAGMA journal_mode=WAL')
  // Old releases insert positionally into the four original tables. Keep
  // them intact and store other areas separately so rollback stays usable.
  const schema={
    views:['page TEXT, visitor TEXT, day INTEGER, device TEXT','page'],
    plays:['play TEXT, visitor TEXT, day INTEGER, started INTEGER, last INTEGER, online INTEGER, seconds INTEGER, seq INTEGER','play'],
    tasks:['attempt TEXT, job TEXT, day INTEGER, result TEXT','attempt'],
    places:['play TEXT, place INTEGER, visitor TEXT, day INTEGER','play,place']
  }
  const tables=[]
  for(const [table,[columns,key]] of Object.entries(schema)){
    db.exec(`CREATE TABLE IF NOT EXISTS ${table}(${columns}, PRIMARY KEY(${key}));
      CREATE TABLE IF NOT EXISTS region_${table}(area TEXT NOT NULL,${columns},PRIMARY KEY(area,${key}));
      CREATE INDEX IF NOT EXISTS region_${table}_day ON region_${table}(day);
      CREATE TEMP VIEW all_${table} AS SELECT '${legacy}' AS area,* FROM ${table} UNION ALL SELECT * FROM region_${table};`)
    tables.push(table,'region_'+table)
  }
  db.exec(`CREATE INDEX IF NOT EXISTS viewed ON views(day);
    CREATE INDEX IF NOT EXISTS started ON plays(day);
    CREATE INDEX IF NOT EXISTS by_player ON plays(visitor,day);
    CREATE INDEX IF NOT EXISTS playing ON plays(last);
    CREATE INDEX IF NOT EXISTS attempted ON tasks(day);
    CREATE INDEX IF NOT EXISTS arrived ON places(day);
    CREATE INDEX IF NOT EXISTS region_playing ON region_plays(last);
    CREATE INDEX IF NOT EXISTS region_by_player ON region_plays(visitor,day);`)
  // Keep a pre-existing daily index usable on rollback. New databases need
  // neither the duplicate table nor a persistent trigger.
  if(db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name='visits'").get()){
    tables.push('visits')
    db.exec(`CREATE TEMP TRIGGER keep_legacy_visits AFTER INSERT ON main.plays BEGIN
      INSERT OR IGNORE INTO visits(visitor,day) VALUES(NEW.visitor,NEW.day);
    END`)
  }
  let cleaned=-1
  const cache=new Map()
  function query(sql){
    if(!cache.has(sql))cache.set(sql,db.prepare(sql))
    return cache.get(sql)
  }
  const write=(sql,...args)=>query(sql).run(...args).changes>0
  function clean(today){
    if(today===cleaned)return
    for(const table of tables)write('DELETE FROM '+table+' WHERE day<?',today-89)
    cleaned=today
  }
  function record(body,device,now){
    const today=localDay(now)
    clean(today)
    const {event,page,visitor,play,seq,seconds,job,attempt,place}=body
    const local=(body.area??legacy)===legacy
    const prefix=local?'':'region_',column=local?'':'area,',param=local?'':'?,',values=local?[]:[body.area]
    if(event==='view')return write(`INSERT OR IGNORE INTO ${prefix}views(${column}page,visitor,day,device)
      VALUES(${param}?,?,?,?)`,...values,page,visitor,today,device)
    if(event==='place')return write(`INSERT OR IGNORE INTO ${prefix}places(${column}play,place,visitor,day)
      VALUES(${param}?,?,?,?)`,...values,play,place,visitor,today)
    if(job){
      // A fast completion can arrive before start. Keep its result and count one attempt.
      return write(`INSERT INTO ${prefix}tasks(${column}attempt,job,day,result)
        VALUES(${param}?,?,?,?) ON CONFLICT(${column}attempt) DO UPDATE SET result=excluded.result
        WHERE result='start' AND excluded.result!='start' AND job=excluded.job`,
        ...values,attempt,job,today,event.slice(4))
    }
    // Recover at most one interval if the opening event was lost. Exits are terminal.
    const online=event==='exit'?-1:event==='pause'?0:1
    const initial=Math.min(maxStep,seconds)
    return write(`INSERT INTO ${prefix}plays(${column}play,visitor,day,started,last,online,seconds,seq)
      VALUES(${param}?,?,?,?,?,?,?,?) ON CONFLICT(${column}play) DO UPDATE
      SET last=excluded.last,online=excluded.online,seconds=max(seconds,min(?,excluded.last-started+2)),seq=excluded.seq
      WHERE visitor=excluded.visitor AND online!=-1 AND excluded.seq>seq`,
      ...values,play,visitor,today,now-initial,now,online,initial,seq,seconds)
  }
  function stats(days,now){
    const today=localDay(now),from=today-days+1
    clean(today)
    const get=(sql,...args)=>query(sql).get(...args)
    const ids=Object.keys(labels.areas??{[legacy]:labels})
    const title=(id,group,key)=>{
      const area=areaLabels(labels,id)
      return (labels.areas?(area?.name??id)+' · ':'')+(area?.[group]?.[key]??String(key))
    }
    const byArea=new Map(ids.map(id=>[id,{name:areaLabels(labels,id).name,pv:0,uv:0,players:0,games:0,duration:null,online:0}]))
    for(const [sql,cutoff] of [
      ['SELECT area,count(*) pv,count(DISTINCT visitor) uv FROM all_views WHERE day>=?',from],
      ['SELECT area,count(DISTINCT visitor) players,count(*) games,round(avg(seconds)) duration FROM all_plays WHERE day>=?',from],
      ['SELECT area,count(DISTINCT visitor) online FROM all_plays WHERE last>? AND online=1',now-50]
    ]){
      for(const {area,...counts} of query(sql+' GROUP BY area').all(cutoff)){
        if(byArea.has(area))Object.assign(byArea.get(area),counts)
      }
    }
    return {
      ...get('SELECT count(*) pv,count(DISTINCT visitor) uv FROM all_views WHERE day>=?',from),
      ...get('SELECT count(DISTINCT visitor) players,count(*) games,round(avg(seconds)) duration FROM all_plays WHERE day>=?',from),
      ...get('SELECT count(DISTINCT visitor) online FROM all_plays WHERE online=1 AND last>?',now-50),
      ...get(`WITH firsts AS (SELECT visitor,min(day) d FROM all_plays GROUP BY visitor)
        SELECT count(*) cohort,count(*) FILTER (WHERE EXISTS (
          SELECT 1 FROM all_plays p WHERE p.visitor=f.visitor AND p.day=f.d+1
        )) returned FROM firsts f WHERE f.d BETWEEN ? AND ?`,from-1,today-1),
      areas:Array.from(byArea.values()),
      jobs:query(`SELECT area,job,count(*) total,sum(result='win') wins,sum(result='loss') losses,sum(result='abort') aborted
        FROM all_tasks WHERE day>=? GROUP BY area,job ORDER BY total DESC`).all(from)
        .map(({area,...r})=>({...r,title:title(area,'jobs',r.job)})),
      places:query(`SELECT area,place,count(*) total,count(DISTINCT visitor) people FROM all_places
        WHERE day>=? GROUP BY area,place ORDER BY people DESC,total DESC`).all(from)
        .map(({area,...r})=>({...r,title:title(area,'places',r.place)})),
      devices:query('SELECT device,count(DISTINCT visitor) total FROM all_views WHERE day>=? GROUP BY device ORDER BY total DESC').all(from)
    }
  }
  return {record,stats,close:()=>db.close()}
}
