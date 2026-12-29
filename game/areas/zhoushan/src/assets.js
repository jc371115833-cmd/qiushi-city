// Vite tracks these files in the web manifest. Node tests read the originals.
const urls = import.meta.env
  ? import.meta.glob('../assets/{character,textures,models}/*.{glb,jpg,png}', {
      eager: true,
      query: '?url',
      import: 'default',
    })
  : null

export function asset(path) {
  if (!urls) return path
  const url = urls['../assets/' + path]
  if (!url) throw new Error('舟山校区缺少资源 ' + path)
  return url
}
