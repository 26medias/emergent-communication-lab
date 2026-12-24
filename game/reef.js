// Drawn once at the current resolution. The scene uses a separate seed from play.
function seascape() {
  const canvas = document.querySelector('#water')
  const w = innerWidth, h = innerHeight, res = Math.min(devicePixelRatio, 2, 2800/w)
  canvas.width = w * res
  canvas.height = h * res
  const c = canvas.getContext('2d')
  c.scale(res,res)
  let seed = 788
  const rng = () => ((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  const rand = (a,b) => a+(b-a)*rng()
  const tau = Math.PI*2
  function gradient(g,...colors) {
    colors.forEach((col,i)=>g.addColorStop(i/(colors.length-1),col))
    return g
  }
  function fog(x,y,rx,ry,color) {
    c.save()
    c.translate(x,y)
    c.scale(rx,ry)
    c.fillStyle = gradient(c.createRadialGradient(0,0,0,0,0,1),color,color.slice(0,7)+'00')
    c.fillRect(-1,-1,2,2)
    c.restore()
  }
  function ellipse(x,y,rx,ry,angle,color) {
    c.fillStyle=color
    c.beginPath()
    c.ellipse(x,y,rx,ry,angle,0,tau)
    c.fill()
  }
  function line(points,color,width) {
    c.strokeStyle=color
    c.lineWidth=width
    c.lineCap='round'
    c.beginPath()
    points.forEach(([x,y],i)=> i ? c.lineTo(x,y): c.moveTo(x,y))
    c.stroke()
  }
  c.fillStyle=gradient(c.createLinearGradient(0,0,0,h),'#086482','#075776','#073854','#06263f','#031429')
  c.fillRect(0,0,w,h)
  fog(w*.53,-h*.14,w*.64,h*.98,'#0fafbdb0')
  fog(w*.12,h*.06,w*.52,h*.7,'#01214395')
  fog(w*.99,h*.1,w*.43,h*.8,'#041b4199')
  // Broken surface ridges and columns of sunlight.
  for(let i=0;i<32;i++){
    const x=rand(.29,.8)*w, size=rand(.002,.097)*w, end=x+(x-w*.65)*1.24
    c.beginPath()
    c.moveTo(x,-1)
    c.lineTo(x+size,-1)
    c.lineTo(end+size*2,h*.95)
    c.lineTo(end,h*.95)
    c.closePath()
    c.fillStyle=gradient(c.createLinearGradient(0,0,0,h*.91),
       'rgba(102,249,229,'+rand(.014,.08)+')','rgba(90,219,226,0)')
    c.fill()
  }
  fog(w*.52,0,w*.46,h*.19,'#65f4e33c')
  for(let i=0;i<470;i++){
    const x=rand(-.05,1.05)*w, y=Math.pow(rng(),2)*h*.12
    const sz=rand(.005,.085)*w
    ellipse(x,y,sz,rand(.3,3.8),rand(-.055,.055),
      'rgba(122,231,229,'+rand(.008,.089)*(1-y/(h*.12))+')')
  }
  for(let group=0;group<4;group++){
    const dir=group%2?-1:1, cx=dir===1?.14*w:.87*w, cy=h*[.293,.376,.671,.18][group]
    for(let i=0;i<(w<600?5:13);i++){
      c.save()
      c.translate(cx+rand(-.12,.12)*w,cy+rand(-.051,.051)*h)
      c.rotate(dir*rand(-.28,.02))
      const s=rand(.3,1.15)*Math.min(w/1450,1.25)
      c.scale(dir*s,s)
      c.fillStyle=group===3?'#04355732':'#00223f50'
      c.fill(new Path2D('M-8 0L-18 -5Q-16 0 -18 5L-8 1Q0 8 14 0Q0 -8 -8 0M-7 -2L1 -7L5 -2'))
      c.restore()
    }
  }
  const size=Math.min(h*.00125,w*.0011,1.45)
  function weed(x,y,len,spread,col) {
    const bend=rand(.02,.24)*len
    const pts=Array.from({length:24},(_,i)=>{
      const t=i/23
      return [x+spread*t+bend*Math.sin(t*7)*t,y-len*t]
    })
    line(pts,col,Math.max(2,len*.018))
    for(let i=3;i<24;i+=2) {
      const [x1,y1]=pts[i], tilt=(i%4===3?1:-1)*rand(.29,1.3)
      const leaf=len*rand(.10,.20)*(1-i/34)
      c.save()
      c.translate(x1,y1)
      c.rotate(tilt)
      c.scale(leaf,leaf)
      c.fillStyle=col
      c.fill(new Path2D('M0 0Q-.46 -.44 .02 -1Q.22 -.56 0 0'))
      c.restore()
    }
  }
  function fan(x,y,len,angle,width,col,d) {
    const x2=x+len*Math.sin(angle),y2=y-len*Math.cos(angle)
    line([[x,y],[x2,y2]],col,width)
    if (d<=0) return
    for (const sign of [-1,1])
      fan(x2,y2,len*rand(.59,.91),angle+sign*rand(.08,.76),width*.7,col,d-1)
  }
  for(const flip of [1,-1]){
    c.save()
    if(flip===-1){ c.translate(w,0);c.scale(-1,1) }
    for(let layer=0;layer<3;layer++){
      const coast=['#07405c','#072d49','#051e36'][layer]
      const wid=w*[.58,.47,.37][layer], high=h*[.42,.31,.22][layer]
      const ground=(x)=>h-high*Math.pow(Math.max(0,1-x/wid),2.8)
      for(let i=0;i<60;i++){
        const x=rand(-.025,.99)*wid, y=ground(x)
        const ht=rand(40,225)*(1-x/wid)*size
        if(layer<2 && i%3===0) weed(x,y+16,ht,ht*rand(-.43,.35),coast)
        if (i%4===1) fan(x,y+25,ht*.31,rand(-.4,.4),6,coast,4)
        ellipse(x,y+8,rand(20,56)*size,rand(11,26)*size,rand(-.63,.25),coast)
      }
      c.beginPath()
      c.moveTo(0,h)
      for(let i=0;i<=50;i++) c.lineTo(wid*i/50,ground(wid*i/50))
      c.lineTo(wid,h);c.fillStyle=coast;c.fill()
    }
    for(let i=0;i<19;i++){
      const x=rand(-.04,.15)*w, len=rand(104,361)*size*(1.08-x/(.28*w))
      weed(x,h+8,len,rand(-.32,.31)*len,['#086075','#0a536a','#0c6d78','#073856'][i%4])
    }
    for(let i=0;i<6;i++){
      fan(w*rand(.017,.135),h+21,rand(37,81)*size,rand(-.4,.4),rand(9,14)*size,
        ['#793b68','#c65470','#e77379','#924977','#f79584','#713b67'][i],6)
    }
    for(let i=0;i<50;i++){
      const x=rand(-.05,.31)*w
      ellipse(x,h+10,rand(38,101)*size,rand(15,64)*size,rand(-.4,.24),'#03142a')
      if(i%2) weed(x,h+25,rand(38,170)*size,rand(-60,60)*size,'#04162c')
    }
    c.restore()
  }
  for(let i=0;i<w*h/3550;i++){
    const x=rng()*w,y=rng()*h,r=rand(.4,2)
    ellipse(x,y,r,r,0,'rgba(178,244,234,'+rand(.07,.49)+')')
  }
  for(let i=0;i<w/35;i++){
    const x=(rng()>.5?rand(.8,1):rand(0,.2))*w,y=rand(.11,.97)*h,r=rand(1.7,7)
    c.lineWidth=.8;c.strokeStyle='#9fffff36'
    c.beginPath();c.arc(x,y,r,0,tau);c.stroke()
    ellipse(x-r*.4,y-r*.46,r*.31,r*.125,-.6,'#a2fff980')
  }
  // Fine film grain, no recurring frame cost.
  const grit=document.createElement('canvas')
  grit.width=grit.height=190
  const g=grit.getContext('2d'), p=g.createImageData(190,190)
  for(let i=0;i<p.data.length;i+=4) {
    p.data[i]=p.data[i+1]=p.data[i+2]=rng()<.5?0:255
    p.data[i+3]=rng()*8
  }
  g.putImageData(p,0,0)
  c.fillStyle=c.createPattern(grit,'repeat')
  c.fillRect(0,0,w,h)
}
