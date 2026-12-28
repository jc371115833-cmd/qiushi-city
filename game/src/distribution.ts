// Shared by the Vite web build and the in-game exports. Keep this module
// independent of Node and the DOM so both deliver identical notices and data.
export function licenceText(version:string,parts:readonly string[]){
  return parts.join('\n\n').replace('{version}',version)
}

export function mapDatabase(geography:object,levels:object){
  return JSON.stringify({
    source:'https://www.openstreetmap.org/copyright',
    licence:'https://opendatacommons.org/licenses/odbl/1-0/',
    ...geography,levels
  })
}
