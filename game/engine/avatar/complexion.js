import * as T from 'three'
import { heads } from '../../platform/identity.ts'

// One tile for all characters. The alpha channel stores low-frequency
// variation. Normal-map mipmaps make the pores fade at walking distance.
export function skinDetail() {
  const size = 256
  const heights = new Float32Array(size * size)
  let seed = 3091
  const random = () => (seed = seed * 16807 % 2147483647) / 2147483647
  const index = (x, y) => (y & 255) * size + (x & 255)
  const sample = (x, y) => heights[index(x, y)]
  for (let i = 0; i < heights.length; i++) heights[i] = .12 * (random() - .5)
  // Shallow, irregular depressions, with slightly raised edges.
  for (let i = 0; i < 3400; i++) {
    const cx = size * random(), cy = size * random()
    const r = .63 + .86 * random(), d = .18 + .28 * random()
    for (let y = Math.floor(cy) - 2; y <= cy + 2; y++) {
      for (let x = Math.floor(cx) - 2; x <= cx + 2; x++) {
        const t = ((x - cx) ** 2 + .8 * (y - cy) ** 2) / (r * r)
        if (t < 2) heights[index(x, y)] -= d * (1 - t) * (1 - .5 * t) ** 2
      }
    }
  }
  const pixels = new Uint8Array(size * size * 4)
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const dx = sample(x - 1, y) - sample(x + 1, y)
      const dy = sample(x, y - 1) - sample(x, y + 1)
      const scale = 127 / Math.hypot(dx, dy, 1)
      const i = 4 * index(x, y)
      pixels[i] = 128 + dx * scale
      pixels[i + 1] = 128 + dy * scale
      pixels[i + 2] = 128 + scale
      pixels[i + 3] = T.MathUtils.clamp(145 + sample(x, y) * 205 + 52 * (random() - .5), 0, 255)
    }
  }
  const map = new T.DataTexture(pixels, size, size)
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.repeat.set(4.5, 7)
  map.magFilter = T.LinearFilter
  map.minFilter = T.LinearMipmapLinearFilter
  map.generateMipmaps = true
  map.needsUpdate = true
  return map
}

// The reference is independent of the dynamic position buffer. Lip colour
// and the folds around the eyes must follow their vertices through an edit,
// smile or blink. Units are mm relative to the neutral head's eye line.
export function bindComplexion(geometry, material, index, collarTone) {
  const { position } = geometry.attributes
  const rest = new T.BufferAttribute(new Float32Array(position.count * 3), 3)
  for (let i = 0; i < position.count; i++) {
    rest.setXYZ(i, position.getX(i), position.getY(i) - 47, position.getZ(i))
  }
  geometry.setAttribute('skinRest', rest)
  const h = heads[index]
  const anatomy = new T.Vector4(h.eye, h.seam, h.tip, index >= 2 ? 1 : 0)
  material.onBeforeCompile = (shader) => {
    shader.uniforms.collarTone = { value: collarTone }
    shader.uniforms.anatomy = { value: anatomy }
    shader.vertexShader = `
      attribute vec3 skinRest;
      varying vec4 vSurface;
    ` + shader.vertexShader.replace('#include <beginnormal_vertex>', `
      #include <beginnormal_vertex>
      float nape = (1. - smoothstep(-18., 9., position.y + .55 * position.z))
                 * (1. - smoothstep(16., 54., position.z));
      vec3 neckNormal = normalize(vec3(position.x, -.13 * position.z + .01, position.z - 1.));
      objectNormal = normalize(mix(objectNormal, neckNormal, .93 * nape));
      vSurface = vec4(skinRest,nape);
    `)
    shader.fragmentShader = `
      varying vec4 vSurface;
      uniform vec3 collarTone;
      uniform vec4 anatomy;
      float areaMask(vec2 d,vec2 span){
        vec2 u=d/span;
        return 1.-smoothstep(.025,1.,dot(u,u));
      }
    ` + shader.fragmentShader.replace('#include <roughnessmap_fragment>', `
      #include <roughnessmap_fragment>
      vec2 p = vec2(abs(vSurface.x),vSurface.y);
      float front = smoothstep(32.,74.,vSurface.z);
      float ear = smoothstep(64.,79.,p.x) * (1.-smoothstep(17.,49.,abs(p.y)));
      float cheeks = front * areaMask(p-vec2(41.,-24.),vec2(30.,24.));
      float bridge = front * areaMask(p-vec2(0.,-17.),vec2(18.,35.));
      float forehead = front * areaMask(p-vec2(0.,34.),vec2(47.,31.));
      float tip = front * areaMask(p-vec2(0.,anatomy.z),vec2(15.,12.));
      vec2 socket = p-vec2(anatomy.x,0.);
      float underEye = front * areaMask(socket+vec2(0.,7.),vec2(18.,6.));
      float eyelid = front * areaMask(socket-vec2(0.,5.),vec2(20.,8.));
      float u = p.x / mix(24.,21.,anatomy.w);
      float seam = p.y - anatomy.y - 2.7*u*u;
      float bow = 1.55*areaMask(vec2(p.x-5.,0.),vec2(5.,1.));
      float lipH = seam>0. ? 5.15+bow : 8.2;
      float lipShape = u*u + pow(abs(seam)/lipH,2.);
      float lip = front*(1.-smoothstep(.65,1.37,lipShape));
      float mouthLine = front*(1.-smoothstep(.12,1.4,abs(seam)))*(1.-smoothstep(.81,1.18,u));
      float chin = front*areaMask(p-vec2(0.,anatomy.y-12.),vec2(15.,5.));
      float sheen = max(bridge,max(.68*forehead,.92*tip));
      float grain = texture2D(normalMap,vNormalMapUv).a-.5;
      // Balance the warm scan under daylight, retaining the player's chosen tone.
      vec3 surface = diffuseColor.rgb;
      // Soften the strong ochre scan in the folds while retaining colour
      // differences between complexions. Keep the mouth lining dark.
      float skin = smoothstep(.025,.18,surface.r);
      surface = mix(surface, pow(surface, vec3(.96,.97,.97))*vec3(.995,1.03,1.087),skin);
      surface *= vec3(1.,.979,1.035) + grain * vec3(.058,.071,.085);
      surface *= 1. + (cheeks*(.58+.46*anatomy.w)+ear+tip*.41)*vec3(.112,-.112,-.045);
      // Eyeliner and a faint warm lower eyelid follow the resting lid.
      float curve = clamp(socket.x/16.,-1.,1.);
      float span = smoothstep(-17.,-9.,socket.x)*(1.-smoothstep(13.,19.,socket.x));
      float lidArc = socket.y - (4.15-3.65*curve*curve+.76*curve);
      float edge = front*span*(1.-smoothstep(.6,2.25,abs(lidArc)));
      float crease = front*span*(1.-smoothstep(.18,1.,abs(lidArc-2.7)));
      float water = front*span*(1.-smoothstep(.22,1.7,abs(socket.y+5.2-3.8*curve*curve)));
      surface *= 1.-vec3(.41,.46,.49)*edge*(.68+.78*anatomy.w)-vec3(.105,.185,.16)*crease;
      surface += vec3(.075,.055,.046)*water;
      surface *= 1.+(underEye*.54+eyelid*.46)*vec3(.08,-.11,-.035);
      surface *= 1. + (underEye*.48+eyelid*.64)*vec3(.015,-.082,-.065);
      surface *= 1. - .085*chin;
      surface *= mix(vec3(1.),mix(vec3(1.06,.84,.94),vec3(1.1,.62,.78),anatomy.w),lip);
      surface *= 1. - vec3(.26,.36,.28)*mouthLine;
      diffuseColor.rgb = mix(surface,diffuse*collarTone,vSurface.w);
      roughnessFactor = mix(.525-.084*sheen-.16*lip+.06*eyelid+.062*grain,.76,vSurface.w);
    `).replace('#include <normal_fragment_maps>', `
      #include <normal_fragment_maps>
      // Lip and eyelid surfaces are smoother than the cheeks and nose.
      normal=normalize(mix(normal,nonPerturbedNormal,.57*max(eyelid,lip)));
    `).replace('#include <opaque_fragment>', `
      float grazing = 1. - saturate(dot(normal,geometryViewDir));
      float rim = grazing*grazing*(1.-vSurface.w);
      // Warm diffuse return at thin edges, modulated by the incident light.
      outgoingLight += reflectedLight.indirectDiffuse * (rim*vec3(.32,.10,.065)
                       + (cheeks*.26+ear*.72+tip*.14)*vec3(.094,.028,.018));
      #include <opaque_fragment>
    `)
  }
}

export function eyeSurface(iris) {
  const eyes = new T.MeshStandardMaterial({ map: iris, roughness: .31 })
  eyes.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace('#include <map_fragment>', `
      vec2 centre = vMapUv.x < .5 ? vec2(.291,.292) : vec2(.705,.702);
      vec2 lensUV = (vMapUv - centre - vec2(0.,.003))*.956;
      diffuseColor *= texture2D(map, centre + lensUV);
      float r = length(lensUV);
      float disk = 1.-smoothstep(.107,.123,r);
      float pupil = 1.-smoothstep(.039,.049,r);
      float ring = smoothstep(.04,.055,r)*(1.-smoothstep(.081,.11,r));
      float irisLight = 1.-smoothstep(-.08,.06,lensUV.y);
      vec3 stromal = diffuseColor.rgb * vec3(.48,.8,1.04);
      stromal += vec3(.09,.049,.022)*ring*(.32+.68*irisLight);
      stromal = mix(stromal,vec3(.006,.004,.004),pupil);
      diffuseColor.rgb = mix(diffuseColor.rgb*vec3(.94,.97,1.),stromal,disk);
      diffuseColor.rgb *= .43+.57*(1.-smoothstep(-.012,.069,lensUV.y));
    `).replace('#include <opaque_fragment>', `
      // Window reflection with a softer second catchlight on the lower rim.
      vec2 windowUV = (lensUV-vec2(.036,.038))/vec2(.020,.021);
      float spot = 1.-smoothstep(.32,1.15,length(windowUV));
      float dotLight = 1.-smoothstep(.002,.011,length(lensUV+vec2(.055,.033)));
      outgoingLight += vec3(1.23,1.32,1.41)*(spot+.20*dotLight);
      #include <opaque_fragment>
    `)
  }
  return eyes
}
