import { sin, cos, PI, ramp } from './garmentMesh.js'

// The pen strokes live on the trouser panels themselves. Bind-space distances
// are in millimetres. Fade fine thread below the pixel pitch, keeping the
// silhouette of a pocket legible even in the campus camera.
export const trouserPaint = `
  if (grainLine.w > .5) {
    vec3 p = grainLine.xyz;
    float x = abs(p.x);
    float aa = clamp(max(fwidth(p.x),fwidth(p.y)),.65,5.);
    float thread = 1.-smoothstep(1.,5.5,aa);
    float front = smoothstep(-42.,-9.,p.z);
    float rear = 1.-smoothstep(-95.,-58.,p.z);
    float gusset = (1.-smoothstep(9.,49.,x))*smoothstep(23.,78.,-p.y)
      * (1.-smoothstep(216.,349.,-p.y));
    wash = mix(wash,albedo*(.52+.30*smoothstep(-.20,.34,key)),.65*gusset);

    float top = smoothstep(-171.,-104.,p.y);
    float hem = abs(p.y + 900. - 17.*smoothstep(-29.,31.,p.z));
    float side = abs(p.z + 44. + 6.*sin(p.y*.012));
    float outseam = min(hem,side + 50.*(1.-smoothstep(97.,138.,x)));
    wash *= 1.-.29*(1.-smoothstep(.62,1.4+aa,outseam));

    if (grainLine.w < 1.5) {
      // Faded cotton at the high points, dark indigo in the folded edge.
      vec3 sand = vec3(.75,.548,.38)*(.60+.40*lit);
      float pocket = abs(x-85.);
      float y = p.y - .16*(x-85.);
      float patchEdge = max(pocket-51.+.06*y, max(y-72.,-y-53.+.34*pocket));
      float V = p.y-95.-.22*x;
      float back = min(abs(V),abs(patchEdge));
      float lip = min(abs(patchEdge+5.),abs(V-5.));
      float cotton = .10*(1.-smoothstep(-2.,1.,patchEdge))+.39*(1.-smoothstep(.65,1.5+aa,back));
      wash *= 1.-rear*cotton;
      float stitches = min(abs(outseam-4.),min(lip,abs(back-2.)) + 30.*(1.-rear));
      wash = mix(wash,sand,.46*thread*(1.-smoothstep(.48,.75+aa,stitches)));

      if (p.y < 145. && front > 0.) {
        // Curved scoop, coin pocket and a double-stitched fly.
        float arc = length(vec2(x-145.,(p.y-147.)*1.09))-66.;
        float rim = arc + 2.*smoothstep(132.,148.,x);
        float coin = max(abs(x-111.)-20.,abs(p.y-120.)-12.);
        float inset = 1.-smoothstep(-2.,2.,arc);
        float fold = max(abs(arc),x-149.);
        float fly = p.x + 2.;
        float arch = 24.*sqrt(max(0.,1.-pow(clamp((42.-p.y)/29.,0.,1.),2.)));
        float placket = max(abs(fly-arch),13.-p.y);
        float groove = max(abs(fly),-29.-p.y);
        float edge = min(min(fold,groove),placket);
        if (p.x < 0.) {
          edge = min(edge,max(abs(coin),arc+3.));
          edge = min(edge,max(abs(p.y-124.),max(coin,arc+3.)));
        }
        float cut = 1.-smoothstep(.87,1.8+aa,edge);
        float gold = max(x-148.,min(abs(rim-5.),abs(rim-9.)));
        gold = min(gold,max(abs(placket-4.),13.-p.y));
        gold = min(gold,max(abs(fly+4.),-13.-p.y));
        float stitch = 1.-smoothstep(.41,.71+aa,gold);
        float bartack = min(length(vec2(x-82.,p.y-134.)),length(vec2(x-141.,p.y-88.))) - 2.2;
        float lighter = 1.-smoothstep(.33,1.+aa,bartack);
        // Alternate two short whisker folds at each hip. Their tips are
        // tapered, rather than repeating the pattern down the whole leg.
        float fade = smoothstep(9.,51.,x)*(1.-smoothstep(94.,149.,x));
        float slash = p.y-.49*x+22.+7.*sign(p.x)+.00172*x*x;
        float crease = abs(slash)-7.*fade;
        float streak = abs(slash-15.)-5.*fade;
        wash *= 1.+front*(.13*fade*(1.-smoothstep(-2.,3.,streak))
              -.15*fade*(1.-smoothstep(-1.,2.,crease))-.11*inset-.42*cut);
        wash = mix(wash,sand,front*max(.54*thread*stitch,.78*lighter));
      }
    } else {
      // Double darts, diagonally cut welt and a long pressed crease. The
      // crease tapers out at the knee and breaks over the sneaker.
      float pocket = x-117.+p.y*.45;
      float welt = max(abs(pocket),max(p.y-63.,-120.-p.y));
      float pleat = x-82.+p.y*.062;
      float point = smoothstep(-130.,53.,p.y);
      float dart = abs(pleat + 6.*point)-7.*point;
      float pinch = abs(x-51.-p.y*.10)-4.*smoothstep(-73.,27.,p.y);
      float over = max(x-142.,65.-p.y);
      float arch = 22.*sqrt(max(0.,1.-pow(clamp((-39.-p.y)/23.,0.,1.),2.)));
      float fly = max(min(abs(p.x-1.),abs(p.x-1.-arch)),max(-62.-p.y,p.y-69.));
      float seam = min(min(welt,fly),max(abs(p.y-63.),over));
      float fold = x-96.+6.*sin(p.y*.011);
      float lengthMask = smoothstep(-832.,-705.,p.y)*(1.-smoothstep(-218.,-65.,p.y));
      float shade = .50*(1.-smoothstep(.48,1.39+aa,seam))
        + .42*point*(1.-smoothstep(-1.,1.+aa,min(dart,pinch)))
        + .25*lengthMask*(1.-smoothstep(0.,6.+aa,abs(fold-5.)));
      float ridge = max(point*(1.-smoothstep(1.,5.+aa,abs(pleat-3.))),
                         lengthMask*(1.-smoothstep(1.,7.+aa,abs(fold+3.))));
      float border = 1.-smoothstep(1.,2.+aa,abs(welt-5.));
      float tuck = smoothstep(-227.,-70.,p.y)*(1.-smoothstep(-75.,8.,p.y));
      float crease = abs(x - 130. - .52*p.y + .0011*p.y*p.y - 9.*sign(p.x)) - 14.*tuck;
      float back = max(abs(x-88.)-52.,abs(p.y-10.-.08*x)-4.);
      wash *= 1. + front*(.20*ridge+.16*border-shade-.25*tuck*(1.-smoothstep(-2.,3.,crease)))
                - rear*.45*(1.-smoothstep(.39,1.+aa,abs(back)));
    }
  }
`

// Leather belt with rolled edges, a doubled tip, keeper and brushed brass
// buckle. Sample both seams and loops on the *same* ellipse, so switching
// builds cannot move the stitching into the waistband.
export function denimBelt(g, top, waist, blue) {
  const oval = (a, y, d) => [(waist + d)*sin(a), top + y, -48 + (115 + d)*cos(a)]
  const leather = 0x54433f, edge = 0x362b2b, brass = 0xe6be8f, thread = 0xbd936d
  const y = -16
  g.grid(80, 8, (u, v, i, j) => [
    ...oval(u*PI*2, [-36,-34,-32,-30,-16,-3,-1,0,1][j], [-2,3,4,5,5,5,4,3,1][j]),
    j < 2 || j === 8 ? edge : leather,
    [.72,.86,.74,1,1.02,1,1.24,.96,.72][j],
  ])
  g.grid(80, 2, (u, v) => [...oval(u*PI*2, 1-v*6, 1-21*v), edge, .91-.31*v])
  for (const height of [-29,-4])
    g.grid(80, 1, (u, v) => [...oval(u*PI*2, height+v, 5.6), 0x866759])
  g.grid(18, 6, (u, v) => {
    const bevel = Math.abs(v-.5)
    return [...oval(u*(.55-.13*bevel)-.105, -30+v*27, 8.5-6*bevel**3), v === 0 || v === 1 ? edge : leather, .96+.2*v]
  })
  function strap(a, loop) {
    g.grid(6, 10, (u, v, i) => [
      ...oval(a + (u-.5)*(loop ? .096 : .055), loop ? -45+v*48 : -34+v*35,
         (loop ? 10 : 12)-3*Math.abs(2*u-1)**4-10*ramp(Math.abs(v-.5),.33,.5)),
      loop ? blue : edge, [.4,.71,1,1.13,1.08,.85,.53][i],
    ])
    if (!loop) return
    for (const side of [-1,1]) {
      g.grid(1, 8, (u, v) => [
        ...oval(a+.029*side+.006*u, -40+v*39, 10.35), thread,
      ])
    }
    g.grid(6, 1, (u, v) => [...oval(a + .07*(u-.5), -40+v*1.5, 10.6), thread])
  }
  strap(.224, false)
  for (const a of [-2.52,-1.51,-.51,.55,1.51,2.52,PI]) strap(a,true)

  // The tongue turns around the left rail, then rests on the right rail.
  const path = [[-18,0],[-18,12],[-15,15],[15,15],[18,12],[18,-12],[15,-15],[-15,-15],[-18,-12],[-18,0]]
  for (let i=1;i<path.length;i++) {
    const points = path.slice(i-1,i+1).map(([x,h])=>[x,top+y+h,78])
    g.line(points,i === 7 ? thread : brass,2.55,2)
  }
  g.line([[-17,top+y,79],[-8,top+y,81],[-2,top+y,80]],brass,2,6)
  for (const a of [-.13,-.26,-.39,.32]) {
    g.grid(10, 2, (u,v) => [...oval(a+.012*cos(2*PI*u)*v,y+1.9*sin(2*PI*u)*v,a>0?9.2:5.6),v===1?0x997563:0x222027])
  }
}
