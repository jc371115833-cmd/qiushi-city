// Small line illustrations for the travel desk. They are not navigation
// diagrams. Keep them local so the menu never fetches a destination scene.
const illustrations:Record<string,string>={
  yuquan:[
    'M4 51h140 M18 50V30l14-6 16 6v20 M100 50V30l16-6 14 6v20',
    'M38 50V17h72v33 M30 17h88l-9-5H39z M53 50V23h42v27 M64 50V23m20 0v27',
    'M57 12l7-5h20l7 5 M25 36h6m86 0h6 M8 41V22m-5 12 5-10 6 10m126 8V22m-6 12 6-10 5 10',
  ].join(' '),
  zhoushan:[
    'M9 48q8-6 16 0t16 0 16 0 16 0 16 0 16 0 16 0 16 0 M15 54h18m40 0h19m16 0h22',
    'M57 45l4-24h16l4 24 M59 32l19-6 M58 40l21-6 M58 21h22 M62 20v-9h14v9',
    'M59 11l10-7 10 7z M23 20l34-6m24 0 39 8 M93 41h30l-8 5h-15z M108 41V22l-10 15h10',
    'M32 9q5-1 8 3 2-5 7-5 M112 9q4-1 7 3 2-5 7-5',
  ].join(' '),
  xixi:[
    'M3 48h18l1-17 10-6 11 6v17h13 M91 48h13V31l11-6 10 6v17h20',
    'M74 50C62 43 49 42 32 39V12c21 0 33 4 42 11 9-7 21-11 42-11v27c-17 3-30 4-42 11z',
    'M74 23v27 M38 19q18 0 29 6 M38 25q18 0 29 6 M38 31q18 0 29 6 M81 25q11-6 29-6 M81 31q11-6 29-6',
    'M4 38l8-13 7 13m-7 0v10m116-10 8-13 8 13m-8 0v10',
  ].join(' '),
  huajiachi:[
    'M5 48h28m7 0h68m7 0h25 M17 54h35m22 0h25m17 0h8',
    'M73 44Q54 24 73 5q19 19 0 39 M73 44Q47 39 43 13q14 3 21 14 M73 44q26-5 30-31-14 3-21 14',
    'M73 44Q41 47 29 26q12 0 22 6 M73 44q32 3 44-18-12 0-22 6',
    'M111 14h21m-10-5v14 M122 14q-20-13-12-5l5 5m7 0q20-13 12-5l-5 5',
  ].join(' '),
  zhijiang:[
    'M5 52h138 M16 52V33h39v19 M93 52V33h39v19 M11 33l5-6h39m38 0h39l5 6',
    'M58 52V14h32v38 M55 14h38L88 9H60z M67 9V4h14v5 M68 52v-7a6 6 0 0 1 12 0v7',
    'M81 24a7 7 0 1 1-14 0 7 7 0 1 1 14 0 M74 19v5l4 2 M63 35h22',
    'M22 39v7m9-7v7m9-7v7m9-7v7m51-7v7m9-7v7m9-7v7m9-7v7',
  ].join(' '),
  haining:[
    'M5 46Q74 18 143 46 M5 51h138 M22 56h20m25 0h18m20 0h18',
    // The fifteen openings of Qi'er Bridge rise towards the middle.
    ...Array.from({length:15},(_,i)=>{
      const height=12-Math.round((i-7)**2*.22)
      return `M${8+9*i} 51v-${height}a3 3 0 0 1 6 0v${height}`
    }),
    'M89 31V13h20v20 M87 13l12-9 12 9z M105 22a6 6 0 1 1-12 0 6 6 0 0 1 12 0 M99 18v4l3 2',
    'M18 25l6-10 6 10m-6 0v11m9-13 7-12 7 12m-7 0v9',
  ].join(' '),
  yiwu:[
    'M5 51h138 M11 51V35h25v16 M15 40h16m-16 5h16 M109 51V14l5-6 6 4 7-4 5 6v37',
    'M114 17v26m6-26v26m7-26v26 M92 27a19 19 0 1 1-38 0 19 19 0 1 1 38 0',
    'M54 27h38M73 8c-12 12-12 26 0 38 12-12 12-26 0-38 M57 17q16 7 32 0M57 37q16-7 32 0',
    'M53 26C19 56 96 32 101 12q1-6-13-2 M73 46v5m-10 0h20',
  ].join(' '),
}
const shapes:Record<string,string>={
  bike:'M4 22a6 6 0 1 0 12 0 6 6 0 1 0-12 0 M24 22a6 6 0 1 0 12 0 6 6 0 1 0-12 0 M10 22l6-11 4 11H10m10 0 6-11H16m14 11L25 6h-4M13 8h5',
  scooter:'M5 23a4 4 0 1 0 8 0 4 4 0 1 0-8 0 M26 23a4 4 0 1 0 8 0 4 4 0 1 0-8 0 M5 19l4-6h9l3 8h4l2-7-4-8h-4m5 2h5l1 4h-4M13 23h10',
  board:'M3 14l4 4h26l4-4M8 22a2 2 0 1 0 4 0 2 2 0 1 0-4 0m20 0a2 2 0 1 0 4 0 2 2 0 1 0-4 0',
  kayak:'M2 15q18 8 36 0l-7 9H9z M9 27h22m-9-10 7-9m-4 0 5-4 2 2-3 5z',
  shuttle:'M3 20V6h27l6 9v8h-4M8 23a4 4 0 1 0 8 0 4 4 0 1 0-8 0m16 0a4 4 0 1 0 8 0 4 4 0 1 0-8 0 M16 23h8 M4 15h31M12 6v9m10-9v9',
  car:'M4 22v-7l6-2 6-6h9l5 6 6 2v7h-3 M8 23a4 4 0 1 0 8 0 4 4 0 1 0-8 0m16 0a4 4 0 1 0 8 0 4 4 0 1 0-8 0 M16 23h8 M10 13h20M21 7v6',
  fork:'M5 21V12h6V5h10v12h3M8 23a4 4 0 1 0 8 0 4 4 0 1 0-8 0m11 1a3 3 0 1 0 6 0 3 3 0 1 0-6 0 M11 12l10 5M16 23h3M29 6v20h8',
}
function drawing(d:string,viewBox:string,className:string){
  const ns='http://www.w3.org/2000/svg'
  const svg=document.createElementNS(ns,'svg')
  svg.setAttribute('viewBox',viewBox)
  svg.setAttribute('aria-hidden','true')
  svg.setAttribute('class',className)
  const path=document.createElementNS(ns,'path')
  path.setAttribute('d',d)
  svg.append(path)
  return svg
}
export function campusMark(id:string){
  return drawing(illustrations[id]??'M18 30h100m-12-12 12 12-12 12','0 0 148 60','qw-campus-art')
}
export function vehicleMark(id:string){
  const type=id==='bus'||id==='van'?'shuttle':id
  return drawing(shapes[type]??shapes.car,'0 0 40 32','qw-vehicle-art')
}
