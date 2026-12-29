// Regenerate only from the public domain Natural Earth 1:110m land layer.
// Run from game/ with node areas/yiwu/tools/land.mjs reference/yiwu/land.geojson
import {readFile,writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'

const source=JSON.parse(await readFile(process.argv[2],'utf8'))
assert.equal(source.name,'ne_110m_land')
const shapes=[]
for(const {geometry} of source.features){
  assert.equal(geometry.type,'Polygon')
  const paths=geometry.coordinates.map(ring=>{
    const points=[]
    for(const [lon,lat] of ring){
      assert.ok(Math.abs(lon)<=180 && Math.abs(lat)<=90)
      const point=Math.round((180+lon)*10)+' '+Math.round((90-lat)*10)
      if(points.at(-1)!==point)points.push(point)
    }
    if(points[0]===points.at(-1))points.pop()
    return points.length>=3?'M'+points.join(' ')+'Z':''
  }).join('')
  if(paths)shapes.push(paths)
}
assert.ok(shapes.length>=100)
await writeFile(new URL('../src/land.json',import.meta.url),JSON.stringify(shapes,null,2)+'\n')
console.log('Natural Earth ·',shapes.length,'land shapes at 0.1° precision')
