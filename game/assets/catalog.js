// Shared campus art contributed by sadlywo. The GLBs and textures are
// resolved as URLs, so navigating to an area never preloads its neighbours.
const urls = !import.meta.env
  ? null
  : import.meta.env.MODE === 'portable'
    ? import.meta.glob('./character/portrait-*.jpg', { eager: true, query: '?url', import: 'default' })
    : {
      ...import.meta.glob('./{character,textures}/*.{jpg,png}', { eager: true, query: '?url', import: 'default' }),
      // An unrelated model in a local art directory must never be shipped.
      ...import.meta.glob('./character/{hair-cards,heads,scholar-head,student,studies}.glb', {
        eager: true, query: '?url', import: 'default',
      }),
    }

export function asset(path) {
  if (!urls) return path
  const url = urls['./' + path]
  if (!url) throw new Error('缺少公共素材 ' + path)
  return url
}
