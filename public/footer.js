const footerMotion=(()=>{
 const screen=$('.footer-pixels'), glow=$('.footer-glow')
 const output=screen.getContext('2d'), light=glow.getContext('2d')
 const texture=document.createElement('canvas'), pixels=texture.getContext('2d')
 const mark=['1011110','0011111','0010011','1111111','1111110','1110000','1100000']
 const palettes=[
  ['#091a1e','#1e4249','#47bfb6','#68e69d','#d2fff1'],
  ['#100d19','#382343','#ab68bb','#d8a4fb','#fff2ff'],
  ['#1e0e1b','#552036','#bd483b','#fb8a71','#ffefdb']
 ].map(row=>row.map(hex=>hex.match(/\w\w/g).map(n=>parseInt(n,16))))
 const cell=38, rows=11
 let cols, elapsed=0, active=false, enabled=false, frame, last

 function draw(t){
  const phase=t/4%palettes.length, index=Math.floor(phase)
  const mix=Math.max(0,phase-index-.65)/.35
  const next=palettes[(index+1)%palettes.length]
  const colors=palettes[index].map((rgb,i)=>
   'rgb('+rgb.map((v,j)=>Math.round(v+(next[i][j]-v)*mix)).join(',')+')')
  const center=Math.round(cols*.76)+1
  for(let y=0;y<rows;y++){
   for(let x=0;x<cols+2;x++){
    const wave=Math.sin(1.83*x+2.24*y+t)+Math.sin(.9*x-1.37*y-t*.67)
    const shine=Math.sin(x*.9+y*.59-t*2)
    const solid=mark[y-2]?.[x-center+3]==='1'
    const nearMark=Math.abs(x-center)<=4&&Math.abs(y-5)<=4
    const color=solid ? (shine>.82?4:shine>-.35?3:2) : (wave>1.85&&!nearMark?2:wave>0?1:0)
    pixels.fillStyle=colors[color]
    pixels.fillRect(x*cell,y*cell,cell,cell)
    const flare=Math.sin(x*.57+t*.63)+Math.cos(y*.78-t*.81)
    light.fillStyle=colors[flare>1.77?3:flare>1.3?2:wave>0?1:0]
    light.fillRect(x,y,1,1)
   }
  }
  // Draw the fine vertical lines before displacing the image, so they bend with it.
  pixels.fillStyle='rgba(0,0,0,.22)'
  for(let x=0;x<texture.width;x+=3)pixels.fillRect(x,0,1,texture.height)
  const progress=(t*.29+.46)%1
  const bend=Math.floor(progress*(screen.height-cell))
  const shift=cell*.48*Math.sin(progress*Math.PI)*Math.cos(t*1.2)
  output.drawImage(texture,cell,0,screen.width,bend,0,0,screen.width,bend)
  for(let y=bend;y<bend+cell;y++){
   const dx=shift*(y-bend)/cell
   output.drawImage(texture,cell+dx,y,screen.width,1,0,y,screen.width,1)
  }
  const start=bend+cell, rest=screen.height-start
  output.drawImage(texture,cell+shift,start,screen.width,rest,0,start,screen.width,rest)
 }
 function tick(now){
  if(now-last>=1000/24){
   elapsed+=Math.min(100,now-last)/1000
   last=now
   draw(elapsed)
  }
  frame=requestAnimationFrame(tick)
 }
 function syncPlayback(){
  cancelAnimationFrame(frame)
  if(active&&enabled){
   last=performance.now()
   frame=requestAnimationFrame(tick)
  }
 }
 new ResizeObserver(([{contentRect:{width,height}}])=>{
  if(!height)return
  cols=Math.round(rows*width/height)
  glow.width=cols+2
  glow.height=rows
  texture.width=glow.width*cell
  screen.width=cols*cell
  screen.height=texture.height=rows*cell
  draw(elapsed)
 }).observe(screen)
 new IntersectionObserver(([entry])=>{
  active=entry.isIntersecting
  syncPlayback()
 }).observe(screen)
 return play=>{enabled=play;syncPlayback()}
})()
