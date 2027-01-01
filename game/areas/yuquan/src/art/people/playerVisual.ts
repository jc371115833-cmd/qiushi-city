import { faces, looks } from '../../../../../engine/avatar/wardrobe.js'
import { Color } from 'three'
import type { StudentFactory } from '../../../../../engine/avatar/student'
import { portraitFamily, visiblePortrait } from '../../../../../engine/avatar/selection'
import { guestIndex, guestNames, type Profile } from '../../../../../platform/identity'
import { createPerson, type Person } from './people'
import { vehicleSpecs } from '../../simulation/vehicleSpecs'
import { guestHandheld } from './handheld'

/**
 * One selection per scene. A photo cast or a musician can request its own
 * rig without disturbing the live player's pose, props or vehicle camera.
 */
export class PlayerVisual {
  private selection: {look: number, face: number, portrait: Profile | null} = { look: 3, face: 0, portrait: null }
  private student?: StudentFactory
  private crowdReady = false
  private loadingCrowd?: Promise<void>
  private loading?: Promise<void>
  private preparing = false
  private prepared=''
  private failedAt?:number
  private detailed = false
  revision = 0

  get look() { return this.selection.look }
  get face() { return this.selection.face }
  get usesHazumi() { return !!this.selection.portrait?.hazumi }
  get guest() { return guestIndex(this.selection.portrait) }
  // A light-quality session may not have loaded the student rig yet. Keep
  // the current player in the scene until a full outfit can actually bind.
  get waitingForOutfit() {
    return this.preparing && this.detailed && (this.usesHazumi || this.guest !== undefined)
  }
  get name() { return this.guest !== undefined ? guestNames[this.guest] : this.usesHazumi ? '羽澄 · 纸鹤邮差' : looks[this.look].name }

  select(look: number, face: number, portrait: Profile | null = null) {
    if (!Number.isInteger(look) || !looks[look]) look = 3
    if (!Number.isInteger(face) || !faces[face]) face = 0
    if (portrait?.base !== face || portrait.original) portrait = null
    portrait = visiblePortrait(portrait)
    if (look === this.look && face === this.face && JSON.stringify(portrait) === JSON.stringify(this.selection.portrait)) return
    this.selection = { look, face, portrait: portrait && { ...portrait } }
    this.revision++
  }

  // Never delay entry or overwrite the wardrobe when a model cannot load.
  prepare(enabled: boolean, scope: 'selected'|'library'='library'): Promise<void> | undefined {
    if (import.meta.env?.MODE === 'portable') return undefined
    if (this.detailed !== enabled) {
      this.detailed = enabled
      if (this.student || this.failedAt !== undefined) this.revision++
    }
    if (!enabled) return undefined
    const {portrait}=this.selection
    const illustrated=!!portrait?.anime
    const complete=scope==='selected'&&(this.usesHazumi||this.guest!==undefined)
    const family=scope==='library'?'library':portraitFamily(portrait)
    const key=complete?'outfit':family+(illustrated?'-illustrated':'')
    // The render loop calls prepare every frame. Retry a failed family only
    // after an explicit change, never continuously while the host is offline.
    if(this.loading&&this.prepared===key&&(this.failedAt===undefined||this.failedAt===this.revision))return this.loading
    this.prepared=key
    this.preparing=true
    this.failedAt=undefined
    const request:Promise<void> = import('../../../../../engine/avatar/student')
      .then(({ loadStudent }) => loadStudent(illustrated,family,complete))
      .then(factory => {
        if(this.loading!==request)return
        this.student = factory
        if(!complete)this.crowdReady=true
        if (this.detailed) this.revision++
      })
      .catch(error => {
        if(this.loading!==request)return
        this.failedAt=this.revision
        console.warn('角色模型加载失败，继续使用轻量造型', error)
      })
      .finally(()=>{if(this.loading===request)this.preparing=false})
    return this.loading=request
  }

  // A whole outfit uses only the motion driver. Keep procedural walkers
  // visible until a nearby pedestrian actually needs the shared face atlas.
  prepareVisitors(){
    if(import.meta.env?.MODE==='portable'||!this.detailed||!this.student||this.crowdReady)return
    return this.loadingCrowd??=import('../../../../../engine/avatar/faces.js')
      .then(({loadPortraits})=>loadPortraits(false,'crowd'))
      .then(()=>{this.crowdReady=true})
      .catch(error=>{console.warn('近景行人暂用轻量造型',error)})
  }

  // Borrow the same student rig for close pedestrians, with the shirt and
  // accessories of their lightweight counterpart. Never use the player's face.
  visitor(actor:Person) {
    if(!this.detailed||!this.student)return
    if(!this.crowdReady){void this.prepareVisitors();return}
    const {outer,cap,pack,female,variant}=actor.clothing
    const look=female?2:Math.floor(variant/2)%2
    const face=(female?2:0)+Math.floor(variant/3)%2
    const gear=cap?(pack?'both':'cap'):pack?'bag':''
    const {model,createStride,dispose}=this.student(actor.controls,look,face,null,{shirt:new Color(outer),gear})
    const {step}=createStride()
    actor.pose('idle',0)
    actor.root.add(model)
    actor.body.layers.disableAll()
    return {step,release:()=>{dispose();actor.body.layers.set(0)}}
  }

  create(lightweight = false): Person {
    const actor = createPerson(0, true, Math.max(0, this.look - 3), this.selection)
    if (lightweight || !this.detailed || !this.student) return actor
    try {
      const { model, rig, animate, dispose, createStride } = this.student(actor.controls, this.look, this.face, this.selection.portrait)
      actor.root.add(model)
      // Keep the named control bones and their children active for props. The
      // cockpit draws only the generated lower body plus the articulated gloves.
      actor.body.layers.disableAll()
      const move = actor.pose
      const hold = this.guest === undefined ? undefined : guestHandheld(actor.body, model)
      let stride:ReturnType<typeof createStride>|undefined
      let walking=false
      actor.stride = (speed,dt,action) => {
        if(!walking)move('idle',0) // Stow the last prop, including rain gear.
        walking=true
        stride ??= createStride()
        stride.step(speed,dt,action)
      }
      const release = actor.dispose
      actor.pose = (mode, time, ...args) => {
        stride?.stop()
        walking=false
        move(mode, time, ...args)
        if (!model.visible) return
        const phase = args[1]
        if (this.guest !== undefined && (mode === 'ride' || mode === 'scooter') && typeof phase === 'object' && 'pedalAngle' in phase) {
          const kind = mode === 'ride' ? 'bike' : 'scooter'
          const seat = vehicleSpecs[kind].seat
          animate(time, false, { kind, phase: phase.pedalAngle + Math.PI, steer: phase.barAngle,
            offsetY: seat[1] - .78, offsetZ: seat[2] })
        } else {
          animate(time, mode === 'wave' || mode === 'cheer' || mode === 'five')
          if (args[2] || (args[3] ?? -1) >= 0 || mode === 'dine') hold?.(args[3] ?? -1)
        }
      }
      actor.syncModel = rig.sync
      actor.setCockpit = (inside) => {
        model.visible = !inside
        if (inside) actor.body.layers.set(0)
        else actor.body.layers.disableAll()
      }
      actor.dispose = () => { dispose(); release() }
    } catch (error) {
      this.student = undefined
      this.failedAt=this.revision
      console.warn('角色动作绑定失败，继续使用轻量造型', error)
    }
    return actor
  }
}
