import * as T from 'three'

// Adapted from cclodty's Hazumi preview (MIT, see NOTICE.txt). The GLB
// contains the two colours for each fabric, and painted highlights on
// the hair, eyes and face. Keep those colours out of filmic tone mapping.
const painted = /^(silk|hair_|iris|sclera|lash|eye_|brow_|Lip|ink_|skin_|blush|sun_|gloss|line_|dark_|Mouth|cheek|nose_|ear_|shimmer|face$)/
const noLine = /^(Eye|Iris|Lash|Brow|Art|Nail)/

// Let the main lamp set the colour temperature without the studio rim
// light flattening the shadow side. A patterned part already has painted
// shadows: keep the darker of the painted texel and the shade swatch.
const shadeFragment = `
  vec3 outgoingLight = diffuseColor.rgb;
  #if NUM_DIR_LIGHTS > 0
    vec3 key = directionalLights[0].color;
    float peak = max(key.r,max(key.g,key.b));
    vec3 tint = mix(vec3(1.), key / max(peak,.001), .39);
    tint *= mix(.58,1.,smoothstep(.02,2.65,peak));
    if (uEdge > -1.) {
      float d = dot(normal, directionalLights[0].direction);
      float width = .012 + .75*fwidth(d);
      float lit = smoothstep(uEdge-width,uEdge+width,d);
      lit *= smoothstep(.43,.89,getShadowMask());
      outgoingLight = mix(min(diffuseColor.rgb,uShade),diffuseColor.rgb,lit);
    }
    outgoingLight *= tint;
  #endif
`

// A depth bias lets the brush stroke show through the
// bangs. Fade to zero in profile so it never jumps to a different lock.
const browVertex = `
  #include <project_vertex>
  float facing = normalize(modelViewMatrix[2].xyz).z;
  float bias = uBrowDepth*smoothstep(.20,.73,facing);
  vec4 stroke = projectionMatrix * vec4(mvPosition.xy,mvPosition.z+bias,1.);
  gl_Position.z = stroke.z / stroke.w * gl_Position.w;
`

function surface(source, shade, browDepth) {
  const { name, map, color, side } = source
  const brow = name.startsWith('brow_')
  const edge = painted.test(name) ? -2 : /^(skin|ear)/.test(name) ? -.64 : .10
  const mat = new T.MeshToonMaterial({name, map, color, side: brow ? T.FrontSide : side, toneMapped: false})
  mat.onBeforeCompile = shader => {
    if (brow) {
      shader.uniforms.uBrowDepth = {value:browDepth}
      shader.vertexShader = 'uniform float uBrowDepth;\n'+shader.vertexShader.replace('#include <project_vertex>', browVertex)
    }
    shader.uniforms.uShade = {value:shade}
    shader.uniforms.uEdge = {value:edge}
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <shadowmap_pars_fragment>', `#include <shadowmap_pars_fragment>
        #include <shadowmask_pars_fragment>
        uniform float uEdge;
        uniform vec3 uShade;`)
      .replace(/#include <lights_toon_fragment>[\s\S]+?vec3 outgoingLight = [^;]+;/, shadeFragment)
  }
  mat.customProgramCacheKey = () => brow ? 'hazumi-brow' : 'hazumi-surface'
  return mat
}

// The width follows the shot, capped in metres. Sink the rear hull behind
// the face, and taper it by the nose and eyelids. The renderer still runs
// its built-in morph and skin transforms before this expansion.
const inkVertex = `
  #include <project_vertex>
  vec3 axis = normal;
  #ifdef USE_SKINNING
    axis = mat3(skinMatrix) * axis;
  #endif
  float k = min(-mvPosition.z*.0054/projectionMatrix[1][1], .00265)*uStroke.x;
  if (uStroke.y > .009) {
    vec3 nearEye = vec3(abs(position.x),position.yz) - vec3(.039,1.468,.071);
    k *= smoothstep(.020,.032,length(nearEye * vec3(.69,1.,1.)));
    k *= mix(.69,1.,smoothstep(.0,.015,distance(position,vec3(0.,1.443,.112))));
  }
  mvPosition.xyz += normalize(normalMatrix * axis)*k;
  mvPosition.xyz *= 1. + (.68*k + uStroke.y)/max(-mvPosition.z,.001);
  gl_Position = projectionMatrix * mvPosition;
`

function outline(name, material, shade) {
  const [width,sink] = /^Head/.test(name) ? [1,.010] : /^Ear/.test(name) ? [.75,.002] :
    /^Trim/.test(name) ? [.5,.00015] : /^Hair/.test(name) ? [.86,.00065] :
    /^Hand/.test(name) ? [.69,.0005] : [.80,.00055]
  const color = shade.clone()
  if (material === 'face') color.setRGB(.24,.14,.17)
  else if (/^hair/.test(material)) color.setRGB(.02,.16,.35)
  else if (/^(gold|ivory|white|trim)/.test(material)) color.setRGB(.27,.12,.09)
  color.multiplyScalar(.13)
  const mat = new T.MeshBasicMaterial({color,side:T.BackSide,toneMapped:false})
  mat.onBeforeCompile = shader => {
    shader.uniforms.uStroke = {value:new T.Vector2(width,sink)}
    shader.vertexShader = 'uniform vec2 uStroke;\n'+shader.vertexShader.replace('#include <project_vertex>',inkVertex)
  }
  return mat
}

export function paintHazumi(root, studio, browDepth = .037) {
  const paints = new Map(), inks = new Map(), lines = [], parts = []
  root.traverse(mesh => { if (mesh.isMesh) parts.push(mesh) })
  for (const mesh of parts) {
    const name = mesh.userData.name || mesh.parent.userData.name || mesh.name
    const src = mesh.material
    let paint = paints.get(src)
    if (!paint) {
      const {light,shade} = src.userData
      const dark = light ? new T.Color(...light).convertSRGBToLinear() : src.color.clone()
      if (shade) dark.multiply(new T.Color(...shade.map(v => v**2.2)))
      paint = {dark, mat:surface(src,dark,browDepth)}
      paints.set(src,paint)
    }
    mesh.material = paint.mat
    mesh.castShadow = !/^(Art|Eye|Iris|Lash|Brow|Nail|Ear|Trim|Hand)/.test(name)
    mesh.receiveShadow = !/^(Head|Ear|Art|Hair|Eye|Iris|Lash|Brow|Trim)/.test(name)
    if (noLine.test(name)) continue
    // At roaming distance outline the hair and face, plus the palest
    // silhouettes, which would otherwise disappear against sunlit paving.
    if (!studio && !/^(Head|HairFore|HairBack)/.test(name) &&
        !/^(skin|ivory|white)$/.test(src.name)) continue
    const key = name.split('_')[0]+':'+src.name
    if (!inks.has(key)) inks.set(key,outline(name,src.name,paint.dark))
    const Line = mesh.isSkinnedMesh ? T.SkinnedMesh : T.Mesh
    const line = new Line(mesh.geometry,inks.get(key))
    if (mesh.isSkinnedMesh) line.bind(mesh.skeleton,mesh.bindMatrix)
    line.morphTargetDictionary = mesh.morphTargetDictionary
    line.morphTargetInfluences = mesh.morphTargetInfluences
    line.frustumCulled = mesh.frustumCulled
    line.userData.hazumiInk = true
    lines.push(line)
    mesh.add(line)
  }
  return () => {
    for (const line of lines) line.removeFromParent()
    for (const mat of inks.values()) mat.dispose()
    for (const {mat} of paints.values()) mat.dispose()
  }
}
