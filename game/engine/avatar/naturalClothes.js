import * as T from 'three'
import { knit } from './knit.js'
import { trouserPaint } from './scholarTrousers.js'

const silver = new T.MeshStandardMaterial({ vertexColors:true, side:T.DoubleSide, metalness:.48, roughness:.22 })
const chiffon = new T.MeshStandardMaterial({ vertexColors:true, side:T.DoubleSide, roughness:.68,
  transparent:true, opacity:.48, depthWrite:false })
const cloth = new T.MeshStandardMaterial({ vertexColors:true, side:T.DoubleSide, roughness:.88 })
knit(cloth)
const weave = cloth.onBeforeCompile
cloth.onBeforeCompile = shader => {
  weave(shader)
  shader.vertexShader = 'attribute float denim; varying vec4 grainLine;\n' + shader.vertexShader
    .replace('#include <begin_vertex>', '#include <begin_vertex>\n grainLine = vec4(position * 1000., denim);')
  // Use the same pattern marks (welt, front fly, hem) as the ink variant,
  // printed on the diffuse layer so room lights and shadows still apply.
  shader.fragmentShader = 'varying vec4 grainLine;\n' + shader.fragmentShader
    .replace('#include <color_fragment>', `
      #include <color_fragment>
      vec3 albedo=diffuseColor.rgb;
      vec3 wash=albedo;
      float key = .64;
      float lit = .82;
      ${trouserPaint}
      diffuseColor.rgb=mix(albedo,wash,.72);
      if(grainLine.w>.5){
        vec2 warp = vec2(grainLine.x+.47*grainLine.z,grainLine.y);
        float diagonal = dot(warp,vec2(2.9,-1.6));
        float fibre = sin(diagonal)*(1.-smoothstep(1.,4.,fwidth(diagonal)));
        diffuseColor.rgb *= 1.+fibre*.092;
      }
    `)
}

const swatches = new Map()
export function naturalCloth(tone) {
  if (!swatches.has(tone)) {
    const skin = new T.MeshStandardMaterial({ vertexColors:true, color:new T.Color(tone).multiplyScalar(.72),
      side:T.DoubleSide, roughness:.66 })
    // Broaden diffuse light at the seam shared by wrist and palm. A dark
    // turn under the forearm still follows the light in a rotated pose.
    skin.onBeforeCompile = shader => {
      shader.vertexShader='varying float vPalm;\n'+shader.vertexShader.replace(
        '#include <begin_vertex>', '#include <begin_vertex>\nvPalm=smoothstep(.46,.57,abs(position.x));')
      shader.fragmentShader='varying float vPalm;\n'+shader.fragmentShader.replace('#include <opaque_fragment>', `
        float warmth = dot(outgoingLight/max(diffuseColor.rgb,vec3(.005)),vec3(.27,.57,.16));
        float stepLight = smoothstep(.06, .59, warmth);
        vec3 bounced = diffuseColor.rgb * vec3(1.06,.96,.94) * (.39 + .59*stepLight);
        outgoingLight=mix(outgoingLight,bounced,.39*vPalm);
        #include <opaque_fragment>
      `)
    }
    swatches.set(tone, [cloth, skin, silver, chiffon])
  }
  return swatches.get(tone)
}
