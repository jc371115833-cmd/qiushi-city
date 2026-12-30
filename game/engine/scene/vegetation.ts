// Sway in world metres, anchored at the branch base. The same phase applies
// to neighbouring clusters even when their instance batches or LOD differ.
type Clock = { value: number }
type VertexProgram = { vertexShader: string, uniforms: Record<string, unknown> }

export function addLeafWind(shader: VertexProgram, clock: Clock, mode: 'leaf' | 'grass' | 'sprig') {
  shader.uniforms.foliageTime = clock
  // Yuquan's sprigs use metre-scale geometry. Shared trees are normalised
  // to a unit crown and scaled by the instance matrix at planting time.
  const weight = mode === 'sprig' ? '.085 * clamp(position.y * .3, 0., 1.)'
    : mode === 'grass' ? '.05 * uv.y * position.y' : '.005 * uv.y * position.y'
  shader.vertexShader = 'uniform float foliageTime;\n' + shader.vertexShader.replace(
    '#include <begin_vertex>',
    `#include <begin_vertex>
     #ifdef USE_INSTANCING
       vec2 grovePoint = (instanceMatrix * vec4(position, 1.)).xz;
       float grovePhase = dot(grovePoint, vec2(.38, .15)) + foliageTime * 1.63;
       float sway = sin(grovePhase) + .39 * sin(grovePhase * 2.45 + grovePoint.y);
       transformed.xz += vec2(1., .5) * sway * ${weight};
     #endif`,
  )
}
