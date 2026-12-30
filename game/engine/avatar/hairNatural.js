const {sin,cos,abs,PI}=Math

// Guide coordinates are in mm, eye line at y=47 and +Z towards the camera.
// Curves have overlapping roots but independent tapered ends. The opaque
// bundle and its translucent stray fibres are generated from the same guide.
export function studentFringe(cut, split, lock) {
  const tied=cut===2
  function stroke(points, width, face, value=1, depth=.55*width, turn=0, tail=2.4) {
    lock(points,width,depth,{face,value,turn,tail,compact:true})
  }
  if(tied) lowKnot(split,stroke)
  else layeredCut(split,stroke)
  for(const s of [-1,1]) {
    // Overlap the two banks of the part at the corners of the hairline.
    for(let i=0;i<7;i++){
      const k=i/6, c=cos(i*4.7+s)
      stroke([[split,123-5*k,69+12*k],[split*.6+s*27,134-k*21,71+21*k],
        [s*(62-11*k),110-14*k,61+23*k],[s*(77-9*k),90-18*k,38+33*k],
        [s*76,52,27+11*k]],13+c,[s*.5,.34,1],.62,7.5)
    }
    for(let i=0;i<9;i++){
      const f=i/8,b=sin(4.4*i),q=cos(7*i)
      stroke([[s*63,95,61],[s*72,80,55-19*f],[s*(76+b),62,54-29*f],
        [s*(74+q),41+11*f,45-23*f],[s*(71+b),19+19*f+5*q,36-16*f]],
        2.8+1.3*b,[s,.1,.3],.66+.14*q)
    }
  }
}

function lowKnot(split,stroke){
  // The centre panel blends the two banks into a single rounded crown.
  for(let i=-7;i<=7;i++){
    const x=i/7,b=cos(i*4.5)
    stroke([[split,127,65],[24*x,152-5*x*x+2*b,33],[43*x,160-15*x*x,-5],
      [51*x,146-15*x*x,-60],[57*x,109-14*x*x,-107+25*x*x],
      [52*x,68-13*x*x,-121+24*x*x],[32*x,22,-109+7*x*x],[-6,-15,-96]],
      12+b,undefined,.8+.12*b,6,.67*x,4.1)
  }
  for(const s of [-1,1]){
    // These oblique lengths hide the vertical grain of the scalp cap.
    for(let i=0;i<12;i++){
      const f=i/11,b=sin(i*7.4+s),q=cos(i*4.1)
      stroke([[split*.6,146-18*f,12+65*f],[s*31,154-23*f+3*b,16+60*f],
        [s*(54+14*f),144-29*f+2*b,6+43*f],[s*(71+10*f),126-30*f,-16+35*f],
        [s*(78+6*f+2*b),106-29*f,-42+26*f],[s*(70+5*f),82-29*f,-73+19*f],
        [s*50,54-23*f,-98+11*f],[s*19,18-15*f,-107+5*f],[-4,-13,-89]],
        8.9+1.2*q,[s,.62,-.34],.78+.12*b,5.3+.76*q,.32*s,3.8)
    }
    // Hair from the part flows diagonally behind the ear into the knot.
    for(let i=0;i<18;i++){
      const f=i/17,b=cos(i*5.4+s),q=sin(7.1*i),x=s*f
      stroke([[split*.5+9*x,144-38*f*f,-25+111*f],
        [split*.3+s*(9+34*f),152-50*f*f+2*b,-45+134*f],
        [s*(18+54*f),147-61*f*f+2*q,-73+127*f],
        [s*(25+58*f),120-53*f*f,-105+104*f],
        [s*(27+50*f),84-33*f*f,-118+73*f],
        [s*(18+39*f),41-18*f,-114+35*f],
        [s*(11+18*f)-6,6-5*f,-99+9*f],[-4,-18,-100]],
        12.4+1.8*q,[x,.68,-.67],.77+.12*b,6.6+q,-.78*s,4.8)
    }
    for(let i=0;i<12;i++){
      const f=i/11,c=cos(i*6.6+s),b=sin(i*2.1)
      stroke([[s*45,128-43*f,71-7*f],[s*69,115-41*f+2*c,64-20*f],
        [s*(82+2*b),95-36*f,27-16*f],[s*(80+2*b),76-28*f,-26-8*f],
        [s*67,55-37*f+2*c,-66],[s*46,31-38*f,-94+19*f],
        [s*20,4-13*f,-101+17*f],[-2,-21,-103]],
        6.7+1.8*b,[s,.01,-.31],.8+.1*c,4.8,.69*s,3.5)
    }
    // A loose front lock splits below the cheekbone. Keep the fine side
    // silhouette away from the cheek as the jaw and smile are adjusted.
    for(let i=0;i<8;i++){
      const b=sin(i*7+s),c=cos(3.7*i),f=i/7,end=-47-36*b+9*s
      stroke([[split*.5,123,81],[s*38,120+4*c,92],[s*(58+3*b),99,89+6*c],
        [s*(61+3*b),71+7*c,83+4*c],[s*(68+3*b),41,67+8*c],
        [s*(65+2*b),10,49+7*c],[s*(55+3*b),end*.47,43+8*c],
        [s*(50+3*b),end*.85,44+8*c],[s*(54+3*b),end,51+10*c]],
        i<2?3.7-i*.86:.78+.92*f,[s*.48,0,1],.73+.18*c,1.8,.6*s,1.48)
    }
    for(let i=0;i<8;i++){
      const f=i/7,c=sin(9.5*i)
      stroke([[s*42,123,81],[s*60,103,80],[s*67,76-7*f,73],
        [s*75,42+8*c,52],[s*80,27+6*c,31-6*f],[s*82,22+8*c,12-15*f]],
        1.15+.61*c,[s,.2,.43],.71)
    }
    // Broken, overlapping roots run across the exposed edge of the part.
    for(let i=0;i<10;i++){
      const f=i/9,b=sin(i*4+s),c=cos(i*3.2)
      const x=split*.6+s*(7+31*f)
      stroke([[split*.7,127,60],[split*.8+s*8,122+2*c,81],
        [x*.74+3*c,114+3*b,97-7*f*f],[x+4*c,101+3*b,104-9*f*f],
        [x+10*s,89+5*c,106-13*f*f],[x+19*s,77+7*b,100-17*f*f]],
        3.6+1.7*b,[s*.37,.29,1],.73,3.3,.5*s)
    }
    // Keep the heavier banks over the temples, tapering into the outer brow.
    for(let i=0;i<7;i++){
      const f=i/6,c=cos(i*5+s),b=sin(i*11)
      stroke([[split,122,76],[split+s*(14+12*f),125+3*c,91],
        [s*(32+13*f+4*c),112-4*b,99-6*f],[s*(35+15*f+3*c),88+5*b,102-8*f],
        [s*(43+12*f),59+9*c,96-11*f],[s*(52+9*f+3*b),39+7*b,81-7*f]],
        3+2*f+1.1*c,[s*.58,.12,1],.74+.08*b,2.68,.5*s,1.8)
    }
    // Airy bangs leave a narrow opening just right of the central part.
    for(let i=0;i<9;i++){
      const f=i/8,c=cos(i*5.5+s),b=sin(4*i),x=split*.4+s*(6+36*Math.sqrt(f))+4*b
      stroke([[split,118,78],[split*.76+s*(8+16*f),115+5*b,98-4*f],
        [x*.65+5*c,92+5*b,110-11*f*f],[x*.9+4*c,67+6*b,110-11*f*f],
        [x+4*s+3*b,56+6*c-4*f,104-8*f*f],[x+7*s+4*b,45+5*c-3*f,100-12*f*f]],
        .49+.55*(1+c)+1.21*f*f,[s*.24,.13,1],.71+.1*b,.95,.31*s)
    }
  }
  // A folded chignon sits low against the nape. The coil axis angles back;
  // its outer wraps slide over the central roll and tuck into the collar.
  for(let i=0;i<23;i++){
    const a=i*2*PI/23,b=cos(3.21*i),q=sin(i*12.5)
    const roll=[]
    for(let j=0;j<=10;j++){
      const t=j/10,angle=a+2.04*t
      const r=sin(PI*t)**.8
      roll.push([-6+(41+3*b)*r*cos(angle),-22-13*t+(32+6*q)*r*sin(angle),
        -62-65*t+4*r*cos(angle)+3*b])
    }
    stroke(roll,13.6+2*b,undefined,.74+.14*q,10.9,1.3,5.8)
  }
  for(let i=0;i<8;i++){
    const d=i/7,b=sin(i*4)
    stroke(Array.from({length:16},(_,j)=>{
      const t=j/15,a=t*6.4+1.4+d
      return [-6+(39+6*b)*cos(a),-22+(31+4*b)*sin(a)-10*t,
        -65-48*t-12*d+7*cos(a)]
    }),7.5+b,[0,0,-1],.81+.19*b,5,1.2,4.5)
  }
  for(let i=0;i<12;i++){
    const a=i*2.4,b=sin(i*8)
    stroke([[-3,8,-92],[31*cos(a),-2,-91+22*b],
      [43*cos(a),-35,-96+26*b],[37*cos(a),-57,-112+20*b],
      [42*cos(a),-74+13*b,-105+31*b]],1.25+.5*b,undefined,.79)
  }
}

function layeredCut(split,stroke){
  for(let j=-7;j<=7;j++){
    const x=j/7,b=cos(j*5.71)
    stroke([[split*.7,131,62],[29*x,152-8*x*x,43],[46*x-4,161-16*x*x+2*b,7],
      [52*x+5,156-17*x*x,-41],[61*x,130-18*x*x,-89+11*x*x],
      [65*x-5,105-18*x*x,-111+34*x*x],[68*x,75,-119+39*x*x]],
      10+2*b,undefined,.83+.13*b,6.5,1.2*x)
  }
  // Longer undercut with staggered, outward-turning ends. Short tufts
  // curling in front of it follow the ears and expose the neck centrally.
  for(let i=-14;i<=14;i++){
    const a=1.25*i/14,s=sin(a),c=cos(a),b=sin(i*5.11),q=cos(i*2.7)
    const end=-59+52*abs(s)**3+10*b
    stroke([[53*s,108,-86*c],[78*s,68,-109*c-8],
      [80*s+4*q,34,-102*c-11],[71*s+3*q,10,-82*c-14],
      [56*s+4*b,end*.52,-62*c-12],[59*s+8*b,end*.86,-68*c-11],
      [68*s+9*b,end,-75*c-11+8*b]],6.9+2.6*q,[s,.1,-c],.76+.17*b,5.7,.82*b,2.5)
    if(i%2===0)stroke([[70*s,60,-82*c-7],[66*s,21,-79*c-6],
      [51*s+5*b,-17+13*q,-61*c-7],[47*s+6*q,end*.82,-53*c-5],
      [54*s+12*b,end-11*q,-59*c-9]],5.4+1.5*b,[s,.09,-c],.65+.11*q,3.4,b)
  }
  for(let n=0;n<2;n++)for(let j=-11;j<=11;j++){
    const a=.138*j,s=sin(a),c=cos(a),d=abs(s),b=sin(j*5.6+n),q=cos(j*3.2+n*4.1)
    const end=-6+31*n+44*d**3+10*b
    stroke([[6+12*s,145,-21],[48*s-4*q,145+7*n+4*q,-66*c],
      [76*s-3*q,116+7*n,-105*c-9],[87*s+3*q,83+5*b,-122*c-4],
      [87*s+4*b,52+13*d*d+5*q,-117*c-8+6*q],
      [73*s+6*q,end+16,-101*c-6+6*q],
      [s*(82+8*q)+8*b,end,-109*c-7+12*q]],11.8+2*q,[s,.1,-c],.82+.18*b,8,.89*b,3.2)
  }
  for(const s of [-1,1]){
    // Thin lifted strands sweep past the silhouette of the larger locks.
    for(let i=0;i<9;i++){
      const f=i/8,b=cos(i*13+s),q=sin(i*4.7+s)
      stroke([[split,143-14*f,-3+71*f],[s*(33+3*q),161-13*f+5*b,5+75*f],
        [s*(68+5*b),146-23*f+6*q,-8+98*f],[s*(87+6*b),124-24*f+8*q,-25+102*f],
        [s*(93+4*q),104-23*f+9*b,-47+122*f],[s*(103+8*q),83-19*f+10*b,-68+135*f]],
        2.33+1.24*q,[s,.1,.32],.79+.1*b,1.83,.31*s)
    }
    // Smaller, offset strands break up the lower edge above the collar.
    for(let i=0;i<12;i++){
      const f=i/11,c=cos(7.1*i+s),b=sin(11*i)
      stroke([[s*(52+11*f),72,-68],[s*(69-23*f),26,-49-37*f],
        [s*(56-22*f),-2,-38-29*f],[s*(47-22*f),-24-13*f,-31-25*f],
        [s*(52-25*f+4*c),-40-17*f+6*c,-39-27*f],[s*(65-34*f+5*c),-40-21*f+9*b,-53-32*f]],
        4.13+1.7*b,[s*.86,0,-.5],.83+.14*c,3.2,.59*s,2.1)
    }
    // The over-ear layer curves backwards. Its offset ends and the
    // pointed sideburn below it form two separate edges in profile.
    for(let i=0;i<19;i++){
      const f=i/18,b=sin(5.4*i+s),c=cos(8.1*i)
      stroke([[split*.65,145-20*f,-41+117*f],[s*33,154-12*f+3*b,-46+124*f],
        [s*(65+5*b),141-20*f+5*c,-46+117*f],[s*(84+4*b),110-19*f,-53+112*f],
        [s*(90+4*c),82-11*f+6*b,-54+99*f],
        [s*(86+6*c),62-12*f+6*b,-71+111*f],
        [s*(82+7*b),54-22*f+10*c,-85+118*f]],9.5+2*c,[s,.34,.25],.89+.17*b,6.8,.77*s,2.8)
      stroke([[split*.35,148,-29+89*f],[s*43,154-11*f+5*b,-42+122*f],
        [s*(72+5*b),146-20*f+7*c,-41+117*f],[s*(91+5*b),109-13*f+6*c,-41+106*f],
        [s*(93+6*c),81-6*f+8*b,-51+101*f],[s*(89+8*c),60-11*f+5*b,-74+109*f],
        [s*(95+6*b),51-20*f+11*c,-94+117*f]],3.45+2*c,[s,.41,.17],.74+.13*b,2.38,.68*s)
    }
    for(let i=0;i<14;i++){
      const f=i/13,c=cos(i*7.8+s),b=sin(3.5*i)
      stroke([[s*51,116,63],[s*69,102,64-32*f],[s*(78+3*c),73,56-31*f],
        [s*(75+3*c),49,54-32*f],[s*(71+3*b),30+7*c,50-28*f],
        [s*(60+4*b),1+12*c,58-27*f]],4.7+1.8*c,[s,.12,.51],.73+.14*b,3.4,-.4*s)
    }
    for(let i=0;i<9;i++){
      const f=i/8,b=sin(i*7),c=cos(i*9)
      stroke([[s*74,77,-49],[s*80,48,-40],[s*(76+4*b),30-19*f,-34],
        [s*(70+3*b),17-34*f,-17],[s*(66+4*b),14-31*f+5*c,-2+11*c]],
        3.96+1.1*b,[s,.3,.2],.73+.13*c,3)
    }
    // Layer the split fringe across the brows. Centre locks float just
    // above the nose; the outermost sweep turns outward at eye height.
    const root=split*.69
    for(let n=0;n<2;n++)for(let i=0;i<12;i++){
      const f=i/11,b=sin(i*5.4+s+7*n),c=cos(i*7.7+n*7)
      const x=root*(1-f)+s*(4+65*f)
      const end=69-25*f*f+10*c+9*n
      stroke([[root*.35,141,-17+8*b],[root*.6+s*(12+23*f),153-7*f+6*n+4*c,39],
        [x*.67+11*b+6,145-17*f+6*n+7*c,89-18*f*f+2*b],
        [x+11*b+4*s,116-13*f+6*n,110-33*f*f+5*n+5*c],
        [x-3*s+5*b,92+8*n-12*f+3*c,119-44*f*f+4*n+4*c],
        [x+2*b,end+11,118-42*f*f+4*n],[x+7*s+4*b,end,106-47*f*f+6*n]],
        7.41+2*c,[x*.01,.15,1],.79+.17*b,5.6+1.3*c,.7*s,2.42)
    }
    // Lift several narrow wisps clear of the hairline. Their asymmetric
    // sweep cuts across the larger locks and opens towards the cheek.
    for(let i=0;i<16;i++){
      const f=i/15,b=sin(9.3*i+s),c=cos(i*4+s),x=s*(7+58*f)+8*(1-f)
      stroke([[6,143,-28],[s*(15+17*f),160-13*f+6*c,13+13*c],
        [x*.51+9+11*b,158-16*f+5*c,63+12*c],[x*.88+8*b+3,134-18*f+6*b,113-34*f*f+6*c],
        [x+12*b,105-18*f+6*c,128-39*f*f+8*b],[x+6*b-3*s,85-17*f+7*c,123-39*f*f],
        [x+13*s+9*b,71-23*f+13*c,114-44*f*f]],
        3.37+1.5*c,[x*.01,.29,1],.84+.11*b,2.46+.83*c,.67*s,2.32)
    }
    for(let i=0;i<20;i++){
      const f=i/19,b=sin(i*4.19+s),c=cos(i*8.7+s)
      const x=root*(1-f)+s*(2+54*f),end=49-9*f+10*c
      stroke([[root*.5,142,48],[x*.65+4*c,132+8*b,98-17*f*f],
        [x+6*b,103+6*c,122-23*f*f],[x+4*b,74+6*c,124-26*f*f],
        [x+4*s+3*b,end+11,117-28*f*f],[x+12*s+5*c,end,104-30*f*f]],
        1.84+1.49*b,[s*.45,.12,1],.72+.14*c,1.63,-.5*s,1.91)
    }
  }
}
