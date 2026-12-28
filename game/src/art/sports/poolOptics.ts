import {longPool,trainingPool,type Basin} from '../../world/sports/swimming'

// Trace the refracted view to the nearest tiled wall or floor without
// introducing transparent surfaces, a second scene or a depth prepass.
function frame(p:Basin){
  return `vec4(${p.a[0]},${p.a[1]},${Math.cos(p.angle)},${Math.sin(p.angle)})`
}
export const poolRefraction=`
  bool training=vSurface.x>${(trainingPool.a[0]+longPool.b[0])/2};
  vec4 axes=training?${frame(trainingPool)}:${frame(longPool)};
  vec2 span=vec2(training?${trainingPool.length.toFixed(2)}:${longPool.length.toFixed(2)},${(longPool.half*2).toFixed(2)});
  vec2 across=vec2(-axes.w,axes.z);
  vec2 from=vSurface.xz-axes.xy;
  vec2 plane=vec2(dot(from,axes.zw),dot(from,across)+.5*span.y);
  vec3 ray=refract(normalize(vSurface-cameraPosition),inverseTransformDirection(normal,viewMatrix),.7519);
  vec2 path=vec2(dot(ray.xz,axes.zw),dot(ray.xz,across))/max(.4,-ray.y);
  vec2 wall=mix(plane,span-plane,step(vec2(0.),path))/max(abs(path),vec2(.0001));
  float depth=training?1.12:mix(1.38,1.85,plane.x/span.x);
  float dive=min(min(wall.x,wall.y),depth);
  vec2 under=plane+path*dive;
  bool floorHit=dive>=depth;
  vec2 tile=(floorHit?under:vec2(wall.x<wall.y?under.y:under.x,dive))/.169;
  vec2 aa=clamp(fwidth(tile),vec2(.02),vec2(.5));
  vec2 grid=smoothstep(vec2(.37)-aa,vec2(.59)+aa,abs(fract(tile)-.5));
  float grout=max(grid.x,grid.y)*(1.-smoothstep(.12,.47,max(aa.x,aa.y)));
  float centre=abs(mod(under.y,${(longPool.half*2/longPool.lanes).toFixed(2)})-1.25);
  float endDist=min(under.x,span.x-under.x);
  float laneMask=min(max(centre-.102,1.96-endDist),max(abs(endDist-2.)-.105,centre-.504));
  float wallMask=max(centre-.116,min(abs(dive-.61)-.085,.177-dive));
  float mask=floorHit?laneMask:(wall.x<wall.y?wallMask:abs(dive-.616)-.071);
  float feather=clamp(fwidth(mask),.012,.143);
  float lineMark=1.-smoothstep(-feather,feather,mask);
  vec2 q=tile*.64;
  float ripple=sin(q.x+sin(q.y*1.137+t*.6)+t*.88)+sin(q.y+cos(q.x*.972-t*.84)-t*.47);
  float shine=pow(max(0.,1.-abs(ripple)*2.52),2.)*.222;
  vec3 paint=floorHit?vec3(.86,1.16,1.19):vec3(.48,.85,1.04);
  paint=mix(paint,vec3(.111,.282,.387),lineMark);
  diffuseColor.rgb*=paint*(.958+shine-.26*grout-.144*exp(-2.8*endDist));
`
