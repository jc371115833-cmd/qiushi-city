// One registry for the CLI and the test guide. QA diagnostics such as
// perf.mjs are opt-in and are never run by --all.
import {readdirSync} from 'node:fs'

export const suites=new Map([['smoke','tools/smoke.mjs'],['touch','tools/touch.mjs']])
for(const file of readdirSync(new URL('./qa/',import.meta.url)).sort()){
  if(file.endsWith('-check.mjs'))suites.set(file.slice(0,-10),'tools/qa/'+file)
}
