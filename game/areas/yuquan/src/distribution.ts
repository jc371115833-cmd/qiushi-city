// Used by both the game and its build-time database export.
export function mapDatabase(geography:object,levels:object){
  return JSON.stringify({
    source:'https://www.openstreetmap.org/copyright',
    licence:'https://opendatacommons.org/licenses/odbl/1-0/',
    ...geography,levels
  })
}
