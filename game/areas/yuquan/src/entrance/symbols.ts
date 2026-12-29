const paths={
  arrow:'M4 12h16m-7-7 7 7-7 7',
  back:'M20 12H4m7 7-7-7 7-7',
  settings:'M4 6h7m4 0h5M4 12h3m4 0h9M4 18h9m4 0h3M11 4h4v4h-4zM7 10h4v4H7zM13 16h4v4h-4z',
  person:'M5 21v-2a6 6 0 0 1 6-6h2a6 6 0 0 1 6 6v2M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0',
  pin:'M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 0 1 16 0M15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
  shuffle:'M3 6h3c5 0 7 12 12 12h3m-3-3 3 3-3 3M3 18h3c2 0 3-1 4-3m4-6c1-2 2-3 4-3h3m-3-3 3 3-3 3',
  rotate:'M4 7v5h5M4 12a8.1 8.1 0 1 1 2 5',
  expand:'M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6',
  check:'m4 13 5 5L20 6',
  lock:'M5 11h14v10H5zM8 11V7a4 4 0 0 1 8 0v4m-4 4v2',
  info:'M12 11v6m0-10v.5M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0',
  sun:'M17 12a5 5 0 1 1-10 0 5 5 0 0 1 10 0M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5',
  plane:'m3 11 18-8-7 18-3-8-8-2Zm8 2L21 3',
}
export const icon=(name:keyof typeof paths)=>`<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[name]}"/></svg>`
