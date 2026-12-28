import {DatabaseSync} from 'node:sqlite'

const day=86400
const localDay=t=>Math.floor((t+8*3600)/day)
const uuid=v=>typeof v==='string'&&/^[\da-f]{8}-[\da-f]{4}-4[\da-f]{3}-[89ab][\da-f]{3}-[\da-f]{12}$/.test(v)
const number=n=>Number.isSafeInteger(n)&&n>=0&&n<1e8
// PlayStats advances the clock by at most 30 seconds per report.
const maxStep=30

export function valid(body,labels){
  if(!body||!uuid(body.visitor)||!uuid(body.page))return false
  const {event,play,job,attempt,place,seq,seconds}=body
  const size=Object.keys(body).length
  if(event==='view')return size===3
  if(!uuid(play))return false
  if(event==='place')return size===5&&number(place)&&place<labels.places.length
  if(['job_start','job_win','job_loss','job_abort'].includes(event)){
    return size===6&&uuid(attempt)&&typeof job==='string'&&Object.hasOwn(labels.jobs,job)
  }
  if(size!==6||!number(seq)||!number(seconds))return false
  if(event==='enter')return seq===1&&seconds===0
  return ['pause','exit','beat'].includes(event)&&seq>1&&seconds<=maxStep*(seq-1)
}

// No IPs, raw user agents, URLs, or game saves in this database.
export function activity(file,labels){
  const db=new DatabaseSync(file)
  db.exec(`PRAGMA journal_mode=WAL;
    CREATE TABLE IF NOT EXISTS views(page TEXT PRIMARY KEY, visitor TEXT, day INTEGER, device TEXT);
    CREATE TABLE IF NOT EXISTS plays(play TEXT PRIMARY KEY, visitor TEXT, day INTEGER,
      started INTEGER, last INTEGER, online INTEGER, seconds INTEGER, seq INTEGER);
    CREATE TABLE IF NOT EXISTS tasks(attempt TEXT PRIMARY KEY, job TEXT, day INTEGER, result TEXT);
    CREATE TABLE IF NOT EXISTS places(play TEXT, place INTEGER, visitor TEXT, day INTEGER, PRIMARY KEY(play,place));
    CREATE INDEX IF NOT EXISTS viewed ON views(day);
    CREATE INDEX IF NOT EXISTS started ON plays(day);
    CREATE INDEX IF NOT EXISTS by_player ON plays(visitor,day);
    CREATE INDEX IF NOT EXISTS playing ON plays(last);
    CREATE INDEX IF NOT EXISTS attempted ON tasks(day);
    CREATE INDEX IF NOT EXISTS arrived ON places(day);`)
  const tables=['views','plays','tasks','places']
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
    if(event==='view')return write('INSERT OR IGNORE INTO views VALUES(?,?,?,?)',page,visitor,today,device)
    if(event==='place')return write('INSERT OR IGNORE INTO places VALUES(?,?,?,?)',play,place,visitor,today)
    if(job){
      const result=event.slice(4)
      // A fast completion can arrive before start. Keep its result and count one attempt.
      return write(`INSERT INTO tasks VALUES(?,?,?,?) ON CONFLICT(attempt)
        DO UPDATE SET result=excluded.result WHERE tasks.result='start' AND excluded.result!='start' AND tasks.job=excluded.job`,
        attempt,job,today,result)
    }
    // If enter was lost, recover at most one interval until a clock is established.
    // -1 is terminal. A paused tab (0) may resume, an exited play may not.
    const online=event==='exit'?-1:event==='pause'?0:1
    const initial=Math.min(maxStep,seconds)
    return write(`INSERT INTO plays VALUES(?,?,?,?,?,?,?,?)
      ON CONFLICT(play) DO UPDATE SET last=excluded.last,online=excluded.online,
        seconds=max(plays.seconds,min(?,excluded.last-plays.started+2)),seq=excluded.seq
      WHERE plays.visitor=excluded.visitor AND plays.online!=-1 AND excluded.seq>plays.seq`,
      play,visitor,today,now-initial,now,online,initial,seq,seconds)
  }
  function stats(days,now){
    const today=localDay(now),from=today-days+1
    clean(today)
    const get=(sql,...args)=>query(sql).get(...args)
    return {
      ...get('SELECT count(*) pv,count(DISTINCT visitor) uv FROM views WHERE day>=?',from),
      ...get('SELECT count(DISTINCT visitor) players,count(*) games,round(avg(seconds)) duration FROM plays WHERE day>=?',from),
      ...get('SELECT count(DISTINCT visitor) online FROM plays WHERE online=1 AND last>?',now-50),
      ...get(`WITH firsts AS (SELECT visitor,min(day) d FROM plays GROUP BY visitor)
        SELECT count(*) cohort,count(*) FILTER (WHERE EXISTS (
          SELECT 1 FROM plays p WHERE p.visitor=f.visitor AND p.day=f.d+1
        )) returned FROM firsts f WHERE f.d BETWEEN ? AND ?`,from-1,today-1),
      jobs:query(`SELECT job,count(*) total,sum(result='win') wins,sum(result='loss') losses,sum(result='abort') aborted
        FROM tasks WHERE day>=? GROUP BY job ORDER BY total DESC`).all(from).map(r=>({...r,title:labels.jobs[r.job]})),
      places:query(`SELECT place,count(*) total,count(DISTINCT visitor) people FROM places
        WHERE day>=? GROUP BY place ORDER BY people DESC,total DESC`).all(from).map(r=>({...r,title:labels.places[r.place]})),
      devices:query('SELECT device,count(DISTINCT visitor) total FROM views WHERE day>=? GROUP BY device ORDER BY total DESC').all(from)
    }
  }
  return {record,stats,close:()=>db.close()}
}
