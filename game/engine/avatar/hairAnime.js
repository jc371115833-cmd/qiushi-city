import * as T from 'three'
import { sculptFringe } from './hairLocks.js'

// Keep the main reflection coherent across adjacent locks. A second, shorter
// reflection follows the painted ridges into the tips. The masks use the
// same filtered fibre sheet as the ink portraits, including its alpha taper.
export function animeSilk(tone, brush) {
  const mat = new T.MeshStandardMaterial({
    map: brush, color: tone, vertexColors: true, side: T.DoubleSide, roughness: .86, alphaTest: .21,
  })
  mat.onBeforeCompile = shader => {
    shader.vertexShader = 'varying vec3 vLock;\n' + shader.vertexShader.replace('#include <begin_vertex>', `
      #include <begin_vertex>
      vLock = position;
    `)
    shader.fragmentShader = 'varying vec3 vLock;\n' + shader.fragmentShader
      .replace('#include <map_fragment>', `
        vec4 pen = texture2D(map, vMapUv);
        diffuseColor.a *= pen.a;
      `)
      .replace('#include <color_fragment>', '')
      .replace('#include <opaque_fragment>', `
        vec3 luma = vec3(.26,.65,.09);
        float light = dot(outgoingLight,luma) / max(.011,dot(diffuse,luma));
        float warm = smoothstep(.63,2.0,light);
        float edge = abs(dot(normal,normalize(vViewPosition)));
        float line = 1. - smoothstep(.02,.32,edge);
        float shade = smoothstep(.48,.94,vColor.r);
        float dark = 1. - smoothstep(.016,.054,dot(diffuse,luma));
        vec3 dye = mix(diffuse,vec3(dot(diffuse,luma)),.24);
        vec3 tint = mix(dye*vec3(1.14,1.05,1.15),dye*vec3(1.44,1.12,.91),.32+.45*shade+.23*warm);
        float grain = 1. + .32*(pen.r-.64) - .13*pen.b;
        float lightness = mix(1.59,3.21,dark) * (.65+.28*warm+.12*shade);
        float sweep = .45*pen.g + .55*pen.r;
        float h = vLock.y + .0021*vLock.x*vLock.x + 7.*sin(vLock.x*.047+vLock.z*.027);
        float band = h-118. + 11.*(sweep-.52) + 6.*(vColor.g-.55);
        float fleck = smoothstep(.36,.82,sweep) * (1.-smoothstep(4.,8.,abs(band)));
        float feather = exp(-.0018*band*band)*(.23+.48*sweep);
        float ridge = smoothstep(.62,.94,vColor.g)*(.22+smoothstep(.52,.88,sweep));
        float rim = smoothstep(.29,.45,edge)*(1.-smoothstep(.46,.59,edge));
        float silk = .59*feather+.58*fleck+.36*ridge+.19*rim*warm;
        vec3 base = tint * (vColor.r*grain*lightness);
        vec3 sheen = mix(vec3(.057,.062,.076),vec3(.125,.096,.073),.2+.64*warm);
        vec3 lit = base + sheen * silk * (.15+.85*shade);
        lit = mix(lit,base*.39,clamp(.75*line+.10*pen.b,0.,.92));
        outgoingLight = lit*(.38+.62*smoothstep(.05,.8,light));
        #include <opaque_fragment>
      `)
  }
  return mat
}

const front = [0, .12, 1]

// Fit both the opaque undergrowth and its loose outer fibres to the same
// jaw and temple curves. The outer curl clears the eye at 3/4 view.
export function fitAnimeHair(cut, points) {
  const { smoothstep } = T.MathUtils
  for (let i = 0; i < points.length; i += 3) {
    const x = points[i], y = points[i+1], z = points[i+2]
    const fringe = smoothstep(y,0,34) * smoothstep(z,71,120)
    if (cut === 0) {
      const nape = smoothstep(-z,18,69) * smoothstep(-y,-51,12)
      points[i] *= 1-.095*nape
      points[i+1] -= 9*nape
      points[i+2] += 16*nape - 7*fringe
    } else {
      const open = smoothstep(-x,16,48)*(1-smoothstep(-x,61,94))
      points[i] -= 10*open*smoothstep(z,44,90)*(1-smoothstep(y,57,100))
      // Tuck the lengths behind the ear before they roll back over the
      // shoulder. Only the thin face framing strands stay in front.
      const frontWave = x < 0 ? smoothstep(z,13,47) : 0
      const tuck = smoothstep(Math.abs(x),44,79)*(1-smoothstep(y,36,102))
      const above = z - 7*fringe - tuck*Math.max(0,z+88)*(x < 0 ? .62 : .69)
      const below = T.MathUtils.lerp(-137+.24*(z+75),z,frontWave)
      // Round the forward lock over the shirt collar. Ease back in at the
      // sternum so the tips still rest against the fabric.
      const overCollar=frontWave*smoothstep(-y,17,88)*(1-smoothstep(-y,134,240))
      points[i+2] = T.MathUtils.lerp(above,below,smoothstep(-y,-3,112))+18*overCollar
      points[i+1] += tuck*smoothstep(z,23,77)*20*smoothstep(y,-92,8)
      points[i+1] -= 16*smoothstep(z,45,84)*smoothstep(y,123,166)
    }
  }
}

// The part stays aligned with the base cap when editing a face or swapping
// hairstyles. Stroke widths are radii in head-space millimetres.
export function animeFringe(cut, split, lock) {
  // The draped cut has loose locks in front of the ears. Replace those
  // with the tucked style's free curls after fitting the undergrowth.
  sculptFringe(cut, split, (points, width, depth, style) => {
    const [x,y,z] = points[points.length - 1]
    if (cut === 3 && width < 6 && y > -66 && y < 52 && Math.abs(x) < 84 && z > 45) return
    lock(points, width, depth, style)
  })
  function stroke(width, points, value = 1, tail = 1.9, depth = .56) {
    const x = points[points.length-1][0]
    const face = Math.abs(x) < 43 ? front : [Math.sign(x)*.32,.1,1]
    lock(points, width, width*depth, {face,value,tail})
  }
  if (cut === 0 || cut === 3) crown(cut, lock)
  if (cut === 0) {
    nape(lock)
    short(stroke)
  }
  if (cut === 3) long(stroke)
}

// Overlapping arcs bridge the part to the occiput and the side waves to
// the ears. The wave crests are staggered so the part reads in profile.
function crown(cut, lock) {
  const long = cut === 3
  const { sin, cos } = Math
  for (let k = -4; k <= 4; ++k) {
    const t = k / 4, w = t * t, h = 2 * sin(k * 3.74)
    const x = 64 * t, roll = (long ? 3 : 6) * cos(k * 2.2)
    const path = [
      [12 + x*.31,129,69],
      [9 + x*.68,151-12*w+h,61-11*w],
      [5 + x*.85,167-25*w+h,35],
      [x*.91-roll*.5,170-29*w+h,-14],
      [x+roll*.32,158-27*w+h,-63+19*w],
      [x+roll,126-28*w+h,-104+28*w],
      [x*1.08,77-11*w+5*h,-127+36*w],
    ]
    if (long) path.push([x*1.18+roll,13+h,-137+28*w],[x*1.22+4*roll,-46,-146+25*w],[x*1.39,-102+h*13,-149+40*w])
    else path.push([x+roll,49+h,-122+30*w],[x*.94+roll,32+4*h,-108+40*w])
    lock(path,14.4,6.1,{value:.94+.06*h,loose:k%3===0?1:0,peak:.29,tail:2.1,compact:true})
  }
  for (const d of [-1,1]) {
    for (let k = 0; k < 7; k++) {
      const t = k/6, h = 3*sin(2.6*k+d)
      const path = [
        [9+d*3, 144-27*t, 16+63*t],
        [7+d*33, 162-27*t+h, 12+73*t],
        [d*65, 146-34*t+h, -19+94*t],
        [d*86, 121-27*t+h, -41+95*t],
        [d*92, 91-19*t+h, -58+89*t],
        [d*87, 68-8*t+h, -71+81*t],
      ]
      if (long) {
        path[3][0] += 3*d
        path[4][0] += 6*d
        path[5][0] = d*101
        path.push([d*103,21,-82+86*t],[d*108,-37,-93+89*t],[d*(101+h),-99+h*5,-107+91*t])
      } else path.push([d*69,47+9*t+h,-76+55*t])
      lock(path,16-4*t,7,{value:.93+.04*h,tail:2.25,loose:k%2,compact:true})
    }
    if (!long) {
      const side = (width, points, value=.8)=>lock(points.map(([x,y,z])=>[d*x,y,z]),width,width*.48,{face:[d,0,.28],value})
      side(10,[[59,98,59],[74,75,52],[77,59,37],[71,39,35],[69,25,32]])
      side(4,[[65,83,58],[75,64,46],[77,46,38],[70,37,34],[70,20,32]],1)
      side(7,[[72,99,55],[87,78,47],[83,64,28],[78,54,10],[72,43,-8]])
      side(4,[[73,83,58],[82,66,35],[83,61,4],[79,51,-10],[74,47,-31]],1.33)
      side(3,[[78,88,38],[89,67,26],[85,54,12],[81,53,-1]],1.2)
      side(2.4,[[66,94,61],[82,75,48],[80,56,39],[77,42,39],[73,29,34]])
      side(13,[[59,120,69],[86,94,50],[88,73,21],[85,65,-12],[86,58,-33],[76,41,-51]],.96)
      side(12,[[65,117,4],[83,92,-29],[88,65,-49],[81,42,-60],[68,19,-56]],.94)
      side(8,[[69,116,26],[86,84,-9],[86,62,-36],[77,53,-54],[74,37,-69]],1.2)
      side(8,[[70,106,20],[80,70,-14],[78,51,-24],[74,42,-34],[66,26,-37]],.77)
      side(4,[[72,94,40],[85,72,21],[90,62,-4],[90,61,-26],[82,50,-49]],1.18)
      side(2,[[75,108,36],[91,87,11],[90,68,-16],[90,60,-39],[83,54,-64]],1.21)
      side(4,[[67,115,47],[82,94,32],[85,69,2],[79,55,-14],[78,46,-23]],1.05)
    }
  }
}

function nape(lock) {
  for (let j = -6; j <= 6; j++) {
    const t = j/6, h = t*t, curl = Math.sin(j*2.3), drift = 7*curl
    const points = [
      [67*t,99,-109+43*h],
      [81*t,70,-119+62*h],
      [77*t+drift*.36,37+12*h,-117+72*h],
      [67*t+drift*.24,11+17*h,-109+66*h],
      [56*t+drift*.29,-10+17*h,-90+53*h],
      [43*t+drift*.4,-32+24*h+5*curl,-69+38*h],
      [37*t+drift*.32,-42+28*h+3*curl,-54+32*h],
    ]
    lock(points,15,7,{value:.84+.06*curl,tail:2.9,face:[t,0,-1+h*.8],compact:true})
    if (j%2===0 && Math.abs(j)<5) lock(points.slice(1).map(([x,y,z],i)=>[x+4*t+2*curl,y-3*i/5,z-5]),4,2.7,
      {value:1.08,face:[t,0,-1+h*.8],tail:2.1})
  }
}

function short(s) {
  // Front wave divides into forward- and backward-turning ends. A lower
  // side piece just touches the brow, leaving the other side more open.
  s(7, [[17,116,88], [7,129,106], [-10,110,118], [-23,85,116], [-42,70,109], [-61,70,88]], .89)
  s(5, [[14,118,87], [7,119,108], [-11,86,120], [-14,71,119], [-9,60,113]], 1.13,1.34)
  s(1.5, [[10,114,100], [6,103,120], [-4,81,123], [-6,69,116], [-1,56,111]], .84)
  s(1.1, [[12,108,97], [11,104,119], [1,79,122], [-6,54,119], [-12,46,114]], 1.14)
  s(3.8, [[-1,113,97], [-12,99,119], [-20,81,120], [-33,65,111], [-48,61,99]], .76)
  s(1.2, [[3,111,100], [-9,101,124], [-26,66,122], [-37,51,112]], 1.16)
  s(6.7, [[1,108,96], [-23,106,117], [-56,79,110], [-77,76,85], [-86,80,68]], 1.13)
  s(2.1, [[-16,105,115], [-34,86,120], [-51,65,109], [-54,56,95], [-55,53,88]], .88)
  s(6.4, [[22,114,83],[32,120,108],[43,97,116],[45,79,113],[39,65,106]], .92)
  s(2.1, [[21,118,95],[34,107,117],[37,80,120],[32,67,114],[26,59,109]], 1.18)
  s(.8, [[18,114,95],[25,99,115],[28,74,119],[26,62,112],[27,57,109]])
  s(5.7, [[28,117,91],[46,114,111],[55,93,109],[68,71,96],[83,61,71],[88,64,50]], 1.2)
  s(1.1, [[31,124,94],[49,122,111],[58,91,113],[56,64,107],[62,50,93]])
}

function long(s) {
  for (const d of [-1,1]) {
    for (let k = 0; k<4; k++) {
      const t = k/3, y = Math.sin(k*2.7+d)*3
      s(13, [[9,135,51],[8+d*28,153+y-9*t,42+28*t],[d*56,146+y-18*t,28+44*t],
        [d*78,123-8*t,11+57*t],[d*92,99-3*t,-23+74*t],[d*100,70+y,-43+75*t],
        [d*99,45,-54+72*t],[d*97,18,-67+62*t]], .94+.03*y, 2.6)
    }
  }
  // Wisps turn outwards above the cheek, then back in at the jaw.
  s(4.4, [[8,119,85],[-10,117,105],[-23,94,115],[-45,74,105],[-65,59,92],[-78,38,74],[-85,12,62]], .9, 2.1)
  s(2.2, [[5,114,93],[-9,105,112],[-20,82,119],[-38,67,114],[-61,54,103],[-74,34,89]], 1.12)
  s(.9, [[7,116,88],[-5,109,112],[-13,85,119],[-26,68,116],[-52,53,105]], .88)
  s(3.4, [[7,117,85],[24,115,110],[35,92,118],[53,66,104],[77,48,86],[86,32,54]], 1.14)
  s(1, [[7,114,87],[21,109,112],[28,87,116],[43,63,110],[59,51,100],[77,35,73]], .77)
  s(2.3, [[31,104,99],[50,92,108],[64,63,95],[70,50,86],[78,31,75],[83,19,61]], .85, 2.1)
}

// Ease neighbouring banks into the forehead without clipping their tips.
export function smoothCrown(points) {
  for (let i=0;i<points.length;i+=3) {
    const x = points[i], y = points[i+1], z = points[i+2]
    if (z < 0 || y < 80) continue
    const limit = 178 - .0049*z*z - .0048*x*x
    points[i+1] -= .83*T.MathUtils.smoothstep(z,0,70) * Math.log1p(Math.exp((y-limit)/6)) * 6
  }
}

// Keep these finer guides independent of the sweep behind the ear.
export function templeCurls(lock) {
  const fine = (width, p, value = 1)=>lock(p,width,.57*width,{face:front,value,tail:1.85})
  for (const side of [-1,1]) {
    const sweep = (width,points,value=1)=>lock(points.map(([x,y,z])=>[side*x,y,z]),width,.54*width,
      {face:[side,.12,.38],value,tail:2.4})
    sweep(13, [[11,133,72],[40,130,94],[68,108,92],[88,89,58],[92,75,19],[89,59,-16],[86,31,-48],[89,6,-61]],1.02)
    sweep(11, [[29,125,79],[52,109,96],[77,89,78],[88,78,49],[94,61,16],[96,47,-14],[95,25,-49]],1.08)
    sweep(11, [[31,116,73],[57,97,88],[73,77,67],[82,63,36],[81,56,5],[83,47,-16],[84,29,-47],[83,19,-58]],.87)
    sweep(7, [[39,115,83],[53,87,95],[67,68,82],[77,58,54],[81,54,22],[81,48,6],[79,41,-11]])
    sweep(2.9, [[57,89,84],[69,66,80],[77,56,60],[81,52,39],[78,41,32],[73,31,32]],.85)
    sweep(1.2, [[42,113,91],[61,85,97],[79,71,72],[88,56,35],[90,42,1],[80,28,-23]],1.08)
  }
  fine(3.3, [[-32,108,88],[-49,82,97],[-62,61,86],[-71,48,61],[-73,30,44],[-68,10,42],[-70,-5,42]])
  fine(1.35, [[-40,102,87],[-52,75,97],[-69,53,79],[-76,39,59],[-73,15,51],[-66,4,51]],1.11)
  fine(.7, [[-33,108,91],[-51,80,99],[-62,63,88],[-71,46,70],[-74,27,50],[-68,7,47],[-70,-8,47]])
  fine(1.4, [[-5,117,92],[-19,94,108],[-33,75,110],[-55,61,92],[-68,43,77],[-73,29,67]],.9)
  fine(2.4, [[37,96,90],[51,78,97],[68,58,79],[71,39,58],[66,17,50],[72,1,47]],.88)
  fine(.95, [[28,114,92],[43,84,107],[63,62,88],[74,46,67],[70,24,54],[69,5,53]],1.14)
  fine(.7, [[24,101,99],[37,80,110],[53,65,99],[74,49,75],[77,35,59]],.9)
}
