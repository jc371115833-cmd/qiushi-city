// null means the key is absent. undefined means storage access was denied.
export function readLocal(key:string){
  try{return localStorage.getItem(key)}catch{return undefined}
}

export function writeLocal(key:string,value:string){
  try{localStorage.setItem(key,value);return true}catch{return false}
}

export type SaveStatus='ok'|'blocked'|'changed'

// Compare the bytes a tab actually loaded, including a missing key. Keep
// validation, migrations and merge policies specific to the area.
export function openSlot(key:string,get=readLocal,set=writeLocal){
  let previous=get(key)
  const initial=previous
  let failed=false
  function check():SaveStatus{
    const current=get(key)
    if(current===undefined)return 'blocked'
    // After a denied first read, only an absent key matches the empty
    // document this tab opened. Any existing value must be loaded first.
    if(previous===undefined){
      if(current!==null)return 'changed'
      previous=null
    }
    return previous===current?'ok':'changed'
  }
  function status():SaveStatus{
    const state=check()
    return state==='ok'&&failed?'blocked':state
  }
  function save(value:unknown):SaveStatus{
    const state=check()
    // A failed comparison also leaves unsaved data. Reading again is not
    // enough to clear it. The original snapshot still guards every retry.
    if(state!=='ok'){failed=true;return state}
    try{
      const raw=JSON.stringify(value)
      if(typeof raw!=='string'||(raw!==previous&&!set(key,raw)))throw new Error('write failed')
      if(raw!==previous){
        const checked=get(key)
        if(checked!==raw){
          failed=true
          return checked===undefined||checked===previous?'blocked':'changed'
        }
      }
      previous=raw;failed=false
      return 'ok'
    }catch{failed=true;return 'blocked'}
  }
  function retry(value:unknown):SaveStatus{
    return failed?save(value):'ok'
  }
  return {initial,status,save,retry}
}
