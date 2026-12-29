import {contact,stories,type Issue} from './gazette'

type Pen=CanvasRenderingContext2D
const serif='"Songti SC","STSong","SimSun",serif'
const hand='"STKaiti","KaiTi","Kaiti SC",'+serif
const sans='Arial,"Microsoft YaHei",sans-serif'
const paper='#fcf1d4',black='#25271f',soft='#625d48'

function block(c:Pen,text:string,left:number,y:number,w:number,step:number){
  // Leave the punctuation on the preceding line, even on systems where a
  // full-width Chinese comma and an ASCII quote have different advances.
  let line=''
  for(const char of text){
    if(c.measureText(line+char).width>w&&!/[。，！？、”』」]/.test(char)){
      c.fillText(line,left,y,w);line='';y+=step
    }
    line+=char
  }
  if(line)c.fillText(line,left,y,w)
}

function colophon(c:Pen,ink:string){
  c.save()
  c.translate(286,82)
  c.fillStyle=ink
  c.strokeStyle=ink;c.lineWidth=1.8
  // Roofline of the tower seen across the lawn, drawn for the masthead.
  const dashed=new Path2D('M0 60 Q32 16 64 38 T139 22 Q172 10 226 55 L248 58 M2 68 Q45 31 78 52 T174 41 Q197 39 251 64')
  c.stroke(dashed)
  c.beginPath();c.arc(201,18,15,0,2*Math.PI);c.fill()
  const shape=new Path2D('M22 70 V54 H49 V48 H108 V16 H114 V7 H142 V16 H148 V48 H207 V54 H234 V70 Z')
  c.fill(shape)
  c.beginPath();c.moveTo(128,10);c.lineTo(128,-7);c.stroke()
  c.fillStyle=paper
  c.beginPath();c.arc(128,29,9,0,Math.PI*2);c.fill()
  c.beginPath();c.moveTo(123,25);c.lineTo(128,29);c.lineTo(132,23);c.stroke()
  c.beginPath();c.arc(128,64,9,Math.PI,Math.PI*2)
  c.lineTo(137,71);c.lineTo(119,71);c.fill()
  for(const side of [-1,1])for(let i=0;i<7;i++)c.fillRect(126+side*(28+11*i),57,4,8)
  c.fillStyle=ink;c.fillRect(0,75,254,2)
  c.restore()
}

export function frontPage(c:Pen,issue:Issue,frame:HTMLCanvasElement){
  const {topic,reply,layout}=issue,story=stories[topic],speaker=contact(topic)
  const storyLine=story.answers[reply],title=storyLine.headline[issue.title]
  const ink=topic==='promptbook'?'#953922':'#145a54'
  c.save();c.setTransform(c.canvas.width/800,0,0,c.canvas.height/1040,0,0)
  const bar=(x:number,y:number,w:number,h:number,color=black)=>{
    c.fillStyle=color;c.fillRect(x,y,w,h)
  }
  function type(text:string,x:number,y:number,size:number,color=black,
    font=serif,align:CanvasTextAlign='left',width=730){
    c.fillStyle=color;c.textAlign=align;c.font='bold '+size+'px '+font
    c.fillText(text,x,y,width)
  }
  const rule=(y:number)=>{
    bar(42,y,716,3,ink)
    bar(42,y+6,716,1,ink)
  }
  bar(0,0,800,1040,paper)
  // Tiny deterministic fibres, confined to the margins around the photograph.
  c.fillStyle='#a85b2010'
  for(let j=1;j<=3300;j++)c.fillRect((j*7831.3)%800,(j*j*2357.7)%1040,1+j%4,.54)
  type('求 是 之 城　 /　 之 江 校 区',42,42,14,ink,sans)
  type('Z H I J I A N G     •     C A M P U S    P R E S S',758,41,12,ink,sans,'right')
  bar(42,56,716,1,ink)
  type('山 窗',39,147,91,black,hand,'left',231)
  colophon(c,ink)
  bar(563,76,1,79,ink)
  type('第 '+story.issue+' 期',662,108,25,ink,serif,'center')
  type(story.section.split('').join(' '),662,145,21,black,serif,'center')
  rule(175)
  if(!layout){
    type(title,400,252,55,black,serif,'center',693)
    c.drawImage(frame,42,279,716,402)
    type(story.name+'    /    '+story.caption[issue.frame],42,706,15,soft)
    type('山 窗 现 场',758,706,14,ink,sans,'right')
  }else{
    // The second setting has a vertical lead and a short interview strip.
    c.drawImage(frame,42,205,573,322)
    bar(633,205,125,322,ink)
    const spacing=Math.min(48,278/title.length)
    Array.from(title).forEach((ch,j)=>type(ch,695,366+(j-(title.length-1)/2)*spacing+spacing*.32,
      spacing*.89,paper,serif,'center'))
    type(story.caption[issue.frame],42,551,15,soft)
    type('对话　'+speaker.person,758,551,15,ink,serif,'right')
    bar(42,573,716,1,soft)
    type('问',57,632,32,ink,hand)
    type(storyLine.ask,123,632,29,black,serif)
    type('采访地点　·　'+story.name+'外的'+speaker.name,123,685,17,soft)
  }
  rule(727)
  type('本刊记者　 /　'+story.name,42,770,20,ink)
  // Draw the quotation sign at a fixed width. Some fallback fonts
  // centre the opening quote in a full-width CJK cell.
  c.fillStyle=ink
  for(const x of [488,503]){
    c.beginPath();c.arc(x,765,5.7,0,Math.PI*2);c.fill()
    c.beginPath();c.moveTo(x-5.7,765);c.quadraticCurveTo(x-6,752,x+6,749)
    c.lineTo(x+6,752);c.quadraticCurveTo(x,755,x,764);c.fill()
  }
  type(speaker.role+'　'+speaker.person,523,769,18,ink)
  bar(459,751,1,156,'#887858')
  c.font='18px '+serif;c.fillStyle=black;c.textAlign='left'
  block(c,storyLine.copy,42,805,390,25)
  c.font='bold 18px '+hand
  block(c,storyLine.quote,491,805,264,25)
  bar(42,927,716,1,ink)
  bar(42,945,92,35,ink)
  type('校史一页',88,969,17,paper,serif,'center')
  c.font='16px '+serif;c.fillStyle=black;c.textAlign='left'
  block(c,story.fact,151,959,605,22)
  bar(42,996,716,1,soft)
  type('校史参考浙江大学档案馆资料　·　校刊、人物与采访为游戏创作',42,1019,12,soft,sans)
  type('SHAN CHUANG     /     '+story.issue,758,1019,12,ink,sans,'right')
  c.restore()
}
