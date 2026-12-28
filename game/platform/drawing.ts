export class CanvasCapacityError extends Error {}

// Keep the art and navigation in logical pixels. Halving each axis on touch
// devices saves three quarters of the backing store for large, static maps.
export function drawingContext(width:number,height:number){
  const compact=width*height>=512*512&&globalThis.matchMedia?.('(pointer:coarse)').matches
  for(let scale=compact?.5:1;scale>=.25;scale/=2){
    const canvas=document.createElement('canvas')
    canvas.width=Math.max(1,Math.round(width*scale))
    canvas.height=Math.max(1,Math.round(height*scale))
    const ctx=canvas.getContext('2d')
    if(ctx){
      if(scale!==1)ctx.scale(canvas.width/width,canvas.height/height)
      return ctx
    }
    // A refused allocation can still leave a backing store on the old canvas.
    canvas.width=canvas.height=0
  }
  throw new CanvasCapacityError(`Cannot allocate ${width} × ${height} drawing surface`)
}
