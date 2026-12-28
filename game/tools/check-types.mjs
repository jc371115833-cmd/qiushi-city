// The editor can see every draft. Published builds type-check the selected
// areas only, so a work-in-progress directory cannot break another release.
import {parseArgs} from 'node:util'
import ts from 'typescript'
import {gameDir,readAreas} from './areas.mjs'

const {values}=parseArgs({options:{area:{type:'string'}}})
const catalog=readAreas({preview:values.area})
const {config,error}=ts.readConfigFile('tsconfig.json',ts.sys.readFile)
if(error)throw Error(ts.flattenDiagnosticMessageText(error.messageText,'\n'))
config.include=config.include.flatMap(pattern=>pattern.startsWith('areas/*/')?
  catalog.areas.map(a=>pattern.replace('areas/*',a.dir)):[pattern])
const {fileNames,options,errors}=ts.parseJsonConfigFileContent(config,ts.sys,gameDir)
const program=ts.createProgram(fileNames,options)
const diagnostics=[...errors,...ts.getPreEmitDiagnostics(program)]
if(diagnostics.length){
  const host={getCanonicalFileName:name=>name,getCurrentDirectory:()=>gameDir,getNewLine:()=>'\n'}
  console.error(ts.formatDiagnosticsWithColorAndContext(diagnostics,host))
  process.exitCode=1
}
