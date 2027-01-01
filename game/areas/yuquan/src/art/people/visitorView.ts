import {Frustum,Matrix4,Vector3,type DirectionalLight,type Object3D,type PerspectiveCamera} from 'three'

// Detailed pedestrians keep their rig and stride even when the camera turns
// away. Only the main pass may skip a draw. Mirrors still need the same actor.
export class VisitorView{
  readonly candidates:Object3D[]=[]
  private hidden:Object3D[]=[]
  private clip=new Matrix4()
  private frustum=new Frustum()
  private ray=new Vector3()
  private center=new Vector3()

  begin(camera:PerspectiveCamera,sun:DirectionalLight){
    if(!this.candidates.length)return
    camera.updateMatrixWorld()
    this.frustum.setFromProjectionMatrix(this.clip.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
    sun.target.getWorldPosition(this.ray).sub(sun.getWorldPosition(this.center))
    for(const actor of this.candidates){
      if(!actor.visible)continue
      actor.getWorldPosition(this.center)
      this.center.y+=1
      if(this.reachesView())continue
      this.hidden.push(actor)
      actor.visible=false
    }
  }

  private reachesView(){
    // Sweep the padded body sphere along the light ray. Each plane clips
    // the allowed interval of t >= 0. Keeping the full ray also covers long
    // evening shadows and receivers below the road, without assuming a floor.
    let enter=0,exit=Infinity
    for(const plane of this.frustum.planes){
      const gap=plane.distanceToPoint(this.center)+2.1 // gait, wave, pack and shadow filter
      const velocity=plane.normal.dot(this.ray)
      if(velocity>0)enter=Math.max(enter,-gap/velocity)
      else if(velocity<0)exit=Math.min(exit,-gap/velocity)
      else if(gap<0)return false
      if(enter>exit)return false
    }
    return true
  }

  end(){
    for(const actor of this.hidden)actor.visible=true
    this.hidden.length=0
  }
}
