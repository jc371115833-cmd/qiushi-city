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
  let unconfirmed:string|undefined
  function check():SaveStatus{
    const current=get(key)
    if(current===undefined)return 'blocked'
    // After a denied first read, only an absent key matches the empty
    // document this tab opened. Any existing value must be loaded first.
    if(previous===undefined){
      if(current!==null)return 'changed'
      previous=null
    }
    // A write may have succeeded just before reads became unavailable.
    // Reconcile that exact value only. A different tab's edits still win.
    if(unconfirmed!==undefined){
      if(current===unconfirmed)previous=current
      unconfirmed=undefined
    }
    return previous===current?'ok':'changed'
  }
  function status():SaveStatus{
    const state=check()
    return state==='ok'&&failed?'blocked':state
  }
  function save(value:unknown):SaveStatus{
    try{
      // Encoding a replay can take long enough for another tab to save.
      // Compare against the original snapshot immediately before writing.
      const raw=JSON.stringify(value)
      const state=check()
      if(state!=='ok'){failed=true;return state}
      if(typeof raw!=='string'||(raw!==previous&&!set(key,raw)))throw new Error('write failed')
      if(raw!==previous){
        const checked=get(key)
        if(checked!==raw){
          if(checked===undefined)unconfirmed=raw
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
  // Required records need a conflict check even if this page never
  // edited them. A failed read alone must not create a default record.
  function checkpoint(value:unknown):SaveStatus{
    return failed?save(value):check()
  }
  return {initial,status,save,retry,checkpoint}
}
