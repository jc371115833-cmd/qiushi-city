import { faces, looks } from '../../../../../engine/avatar/wardrobe.js'
import type { StudentFactory } from '../../../../../engine/avatar/student'
import { guestIndex, guestNames, type Profile } from '../../../../../platform/identity'
import { createPerson, type Person } from './people'

/**
 * One selection per scene. A photo cast or a musician can request its own
 * rig without disturbing the live player's pose, props or vehicle camera.
 */
export class PlayerVisual {
  private selection: {look: number, face: number, portrait: Profile | null} = { look: 3, face: 0, portrait: null }
  private student?: StudentFactory
  private loading?: Promise<void>
  private detailed = false
  revision = 0

  get look() { return this.selection.look }
  get face() { return this.selection.face }
  get usesHazumi() { return !!this.selection.portrait?.hazumi }
  get guest() { return guestIndex(this.selection.portrait) }
  get name() { return this.guest !== undefined ? guestNames[this.guest] : this.usesHazumi ? '羽澄 · 纸鹤邮差' : looks[this.look].name }

  select(look: number, face: number, portrait: Profile | null = null) {
    if (!Number.isInteger(look) || !looks[look]) look = 3
    if (!Number.isInteger(face) || !faces[face]) face = 0
    if (portrait?.base !== face) portrait = null
    if (look === this.look && face === this.face && JSON.stringify(portrait) === JSON.stringify(this.selection.portrait)) return
    this.selection = { look, face, portrait: portrait && { ...portrait } }
    this.revision++
  }

  // Never delay entry or overwrite the wardrobe when a model cannot load.
  prepare(enabled: boolean): Promise<void> | undefined {
    if (import.meta.env?.MODE === 'portable') return undefined
    if (this.detailed !== enabled) {
      this.detailed = enabled
      if (this.student) this.revision++
    }
    if (!enabled) return undefined
    if (this.loading) return this.loading
    this.loading = import('../../../../../engine/avatar/student')
      .then(({ loadStudent }) => loadStudent())
      .then(factory => {
        this.student = factory
        if (this.detailed) this.revision++
      })
      .catch(error => {
        console.warn('角色模型加载失败，继续使用轻量造型', error)
      })
    return this.loading
  }

  create(lightweight = false): Person {
    const actor = createPerson(0, true, Math.max(0, this.look - 3), this.selection)
    if (lightweight || !this.detailed || !this.student) return actor
    try {
      const { model, rig, animate, dispose } = this.student(actor.controls, this.look, this.face, this.selection.portrait)
      actor.root.add(model)
      // Keep the named control bones and their children active for props. The
      // cockpit draws only the generated lower body plus the articulated gloves.
      actor.body.layers.disableAll()
      const move = actor.pose
      const release = actor.dispose
      actor.pose = (mode, time, ...args) => {
        move(mode, time, ...args)
        if (model.visible) animate(time, mode === 'wave' || mode === 'cheer' || mode === 'five')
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
      console.warn('角色动作绑定失败，继续使用轻量造型', error)
    }
    return actor
  }
}
