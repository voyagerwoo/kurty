// One registered plate, first in monochrome then in color. The photo stays available if decoding fails.
;(async()=>{
  const plate=$('#plate'), image=plate.querySelector('img')
  if(matchMedia('(prefers-reduced-motion: reduce)').matches || document.body.classList.contains('reading'))return
  await image.decode()
  const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d')
  const w=canvas.width=image.naturalWidth,h=canvas.height=image.naturalHeight
  const mask=document.createElement('canvas'),brush=mask.getContext('2d')
  mask.width=480;mask.height=200
  const pixels=brush.createImageData(480,200)
  const arrival=Float32Array.from({length:480*200},(_,i)=>{
    const x=i%480,y=Math.floor(i/480)
    return Math.abs(x-335)*.00135+Math.abs(y-100)*.0018+.035*Math.sin(y*.14+x*.04)+.017*Math.sin(y*12.2)+.035*Math.sin(i*571.23)
  })
  const layer=document.createElement('canvas'),ink=layer.getContext('2d')
  layer.width=w;layer.height=h
  function pass(time,filter){
    ink.clearRect(0,0,w,h)
    for(let i=0;i<arrival.length;i++)pixels.data[4*i+3]=255*(time-arrival[i])*9
    brush.putImageData(pixels,0,0)
    ink.save()
    ink.globalCompositeOperation='source-over'
    ink.drawImage(mask,0,0,w,h)
    ink.globalCompositeOperation='source-atop'
    ink.filter=filter
    ink.drawImage(image,0,0)
    ink.restore()
    ctx.drawImage(layer,0,0)
  }
  const start=performance.now()
  function draw(now){
    const t=(now-start)/1250
    if(t>=1.2 || !plate.isConnected || document.body.classList.contains('reading')){
      canvas.remove();image.style.opacity='';return
    }
    ctx.clearRect(0,0,w,h)
    pass(t+.12,'grayscale(1) contrast(1.3)')
    ctx.save()
    ctx.globalAlpha=Math.min(1,Math.max(0,t*2-.32))
    pass(t-.22,'none')
    ctx.restore()
    requestAnimationFrame(draw)
  }
  draw(start)
  plate.append(canvas)
  image.style.opacity=0
})().catch(()=>{})
