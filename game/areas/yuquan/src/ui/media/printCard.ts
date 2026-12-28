import {campusPortrait} from '../../art/teaching/yuquanPrint'
import {download} from '../ui'

// Keep the exported image independent of canvas resolution and screen rotation.
export function saveCampusCard(moves:number){
  const paper=document.createElement('canvas')
  paper.width=1800;paper.height=1080
  const c=paper.getContext('2d')!
  c.fillStyle='#f9f0d8';c.fillRect(0,0,1800,1080)
  c.drawImage(campusPortrait(),60,60)
  c.fillStyle='#183d45'
  c.font='98px Brush,serif';c.fillText('在玉泉重逢',63,940)
  c.font='bold 29px "Microsoft YaHei",sans-serif'
  c.fillText('GTA：求是之城　 /　 浙江大学玉泉校区',68,1006)
  c.fillStyle='#365854';c.font='31px "Microsoft YaHei",sans-serif'
  c.fillText('教十一，1962 年。教十二，1978 年。',724,918)
  c.fillText('从正门走进校园，又是那条熟悉的林荫道。',724,983)
  c.translate(1597,932);c.rotate(-.083)
  c.strokeStyle=c.fillStyle='#af432e';c.lineWidth=6;c.textAlign='center'
  c.strokeRect(-118,-76,236,152)
  c.lineWidth=2;c.strokeRect(-109,-67,218,134)
  c.font='bold 44px "Microsoft YaHei",sans-serif';c.fillText(moves+' 步复原',0,-6,195)
  c.font='bold 23px Arial';c.fillText('Y U Q U A N',0,43)
  download(paper.toDataURL('image/jpeg',.953),'求是之城-玉泉记忆-'+moves+'步.jpg')
}
