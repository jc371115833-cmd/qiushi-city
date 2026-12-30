import { DoubleSide, LoadingManager, Mesh, SkinnedMesh, type Object3D } from 'three'
import { asset } from '../../assets/catalog.js'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { clone } from 'three/addons/utils/SkeletonUtils.js'
import { guestFiles, guestIndex, type Profile } from '../../platform/identity'
import { bindGuestRig } from './guestRig'

// Vite resolves URLs, but only the selected character is downloaded. Keep
// the source scene immutable so the studio and campus never share a pose.
const originals = new Map<number,Object3D>()
const requests = new Map<number,Promise<boolean>>()
type Binding = ReturnType<typeof bindGuestRig>
type Guest = {root?:Object3D,rig?:Binding,driver:Object3D,visible:boolean}
const active = new WeakMap<Object3D,Guest>()
const rigs = new WeakMap<Object3D,Binding>()

// Start while the campus is built, so the first playable frame uses the chosen skin.
export function prepareProfileGuest(profile?:Profile|null) {
  const id=guestIndex(profile)
  if(id===undefined || import.meta.env?.MODE==='portable') return undefined
  return prepareGuest(id)
}

export function prepareGuest(id:number): Promise<boolean> {
  const prev = requests.get(id)
  if (prev) return prev
  if (!guestFiles[id] || import.meta.env?.MODE === 'portable') return Promise.resolve(false)
  // A missing optional skin should not reject the campus loading manager.
  const pending = Promise.resolve().then(()=>{
    const url = asset('character/guests/'+guestFiles[id]+'.glb')
    return new GLTFLoader(new LoadingManager()).loadAsync(url)
  }).then(({scene})=>{
    scene.traverse(node=>{
      if (node instanceof Mesh) {
        node.castShadow = node.receiveShadow = true
        node.frustumCulled = false
        // Thin hair cards need both sides and a soft highlight under studio lights.
        for (const m of [node.material].flat()) {
          if (m.name !== 'Hair' || !m.alphaTest) continue
          m.side = DoubleSide
          m.alphaToCoverage = true
          m.alphaTest = .23
          m.metalness = .02
          m.roughness = .76
          m.specularIntensity = .24
          m.normalScale?.setScalar(.18)
        }
      }
    })
    originals.set(id,scene)
    return true
  }).catch(error=>{
    requests.delete(id)
    console.warn('整套角色加载失败',guestFiles[id],error)
    return false
  })
  requests.set(id,pending)
  return pending
}

export function guestRigOf(parent:Object3D){
  const own = active.get(parent)
  if(own)return own.rig
  const mesh = parent.getObjectByName('CampusGuest')
  return mesh && rigs.get(mesh)
}

export function removeGuest(host:Object3D){
  const guest=active.get(host)
  if(!guest)return
  active.delete(host)
  guest.driver.visible=guest.visible
  guest.root?.removeFromParent()
  guest.root?.traverse(node=>{if(node instanceof SkinnedMesh)node.skeleton.dispose()})
}

export function equipGuest(host:Object3D,driver:Object3D,portrait?:Profile|null){
  removeGuest(host)
  const id=guestIndex(portrait)
  if(id===undefined)return
  const guest:Guest={driver,visible:driver.visible}
  active.set(host,guest)
  const attach=()=>{
    const asset=originals.get(id)
    if(!asset||active.get(host)!==guest)return
    const root=guest.root=clone(asset)
    root.name='CampusGuest'
    host.add(root)
    try{
      guest.rig=bindGuestRig(root,driver)
      guest.rig.sync()
      rigs.set(root,guest.rig)
      driver.visible=false
    }catch(error){
      removeGuest(host)
      console.warn('模型绑定失败',guestFiles[id],error)
    }
  }
  if(originals.has(id))attach()
  else void prepareGuest(id).then(attach)
}

export function syncGuest(host:Object3D,blink=0){
  active.get(host)?.rig?.sync(blink)
}

// Opening the wardrobe clones a walker with its driver. A guest has its own
// skeleton and must be fitted to the new driver independently.
export function cloneWithoutGuest<T>(host:Object3D,make:()=>T){
  const guest=active.get(host)
  if(!guest?.root)return make()
  guest.root.removeFromParent()
  guest.driver.visible=guest.visible
  try{return make()}finally{
    guest.driver.visible=false
    host.add(guest.root)
  }
}
