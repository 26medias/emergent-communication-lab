// The three numbers in an animal ID are its coat, body and pearl count minus one.
const coats = [
  ['mint','freckles','#d8fff0','#5cf4cf','#17c1b3','#086486','#113a68'],
  ['coral','stripes','#fff4c3','#ffb293','#fc7669','#cc3659','#711e53'],
  ['gold','scales','#fffbc5','#ffdf67','#ffad39','#d86035','#93314c']
]
const bodies=['jelly','puffer','earfin']
const parts = id => [Math.floor(id/9),Math.floor(id/3)%3,id%3]
const animalName = id => {
  const [a,b,t] = parts(id)
  return coats[a][0]+' '+bodies[b]+' with '+coats[a][1]+' and '+(t+1)+(t?' pearls':' pearl')
}
let serial=0
function creature(id) {
  const [a,b,t] = parts(id)
  const [, ,light,hi,mid,lo,ink]=coats[a]
  const uid='s'+serial+++'x'
  const fill=k=>'url(#'+uid+k+')'
  const shape=[
    'M47 136C43 89 69 44 127 42C187 39 218 90 214 137C212 164 189 162 180 157Q161 176 131 161Q102 176 82 158C69 165 48 158 47 136Z',
    'M44 125Q44 83 79 56Q125 21 181 55C210 74 222 101 215 142C206 185 166 207 124 203C81 202 45 175 44 125Z',
    'M57 131C57 92 78 55 126 54C187 53 201 99 202 134Q202 163 180 178C153 200 101 194 79 177Q57 161 57 131Z'
  ][b]
  const path=(d,color,attrs='')=>'<path d="'+d+'" fill="'+color+'" '+attrs+'/>'
  const oval=(x,y,rx,ry,color,attrs='')=>'<ellipse cx="'+x+'" cy="'+y+'" rx="'+rx+'" ry="'+ry+'" fill="'+color+'" '+attrs+'/>'
  const stroke=(d,color,width)=>path(d,'none','stroke="'+color+'" stroke-width="'+width+'" stroke-linecap="round"')
  const pair=(content)=>content+'<g transform="translate(260) scale(-1 1)">'+content+'</g>'
  let s='<svg aria-hidden="true" class="animal" viewBox="0 0 260 240" xmlns="http://www.w3.org/2000/svg"><defs>'
  s+='<radialGradient id="'+uid+'body" cx="41%" cy="22%" r="80%"><stop stop-color="'+light+'"/><stop offset=".36" stop-color="'+hi+'"/><stop offset=".7" stop-color="'+mid+'"/><stop offset="1" stop-color="'+lo+'"/></radialGradient>'
  s+='<linearGradient id="'+uid+'fin" x1=".2" y1="0" x2=".6" y2="1"><stop stop-color="'+light+'"/><stop offset=".33" stop-color="'+hi+'"/><stop offset=".73" stop-color="'+mid+'"/><stop offset="1" stop-color="'+lo+'"/></linearGradient>'
  s+='<linearGradient id="'+uid+'tendril" x1="0" y1="0" x2="0" y2="1"><stop stop-color="'+ink+'"/><stop offset=".42" stop-color="'+mid+'"/><stop offset="1" stop-color="'+hi+'"/></linearGradient>'
  s+='<clipPath id="'+uid+'clip">'+path(shape,'white')+'</clipPath></defs>'
  const body=fill('body'), fin=fill('fin')
  const outline='stroke="'+ink+'" stroke-width="2.4" stroke-linejoin="round"'
  if(b===0) {
    s+='<g class="fins">'+pair(
      stroke('M102 149C108 198 55 190 76 215',fill('tendril'),8)+
      stroke('M123 145C90 190 144 180 114 219',fill('tendril'),11)+
      stroke('M81 139C97 179 35 178 56 201',fill('tendril'),4)+
      stroke('M103 149C136 186 70 211 98 228',fill('tendril'),4))+'</g>'
    s+=oval(130,149,73,21,ink)
  }
  if(b===1) {
    s+='<g class="fins">'+pair(
      path('M58 115Q13 92 13 116Q8 144 20 152Q30 161 58 139Z',fin,outline)+
      stroke('M44 127L22 116M46 132L23 134',light,3))+'</g>'
    for(let i=0;i<18;i++){
      const angle=i*20+10
      s+='<g transform="translate(130 121) rotate('+angle+')">'+
        path('M-13 -77Q-4 -96 4 -99Q9 -98 12 -75Z',fin,outline)+'</g>'
    }
  }
  if(b===2) {
    s+='<g class="fins">'+pair(
      path('M86 101C74 54 44 22 19 32C7 41 20 97 71 121Z',fin,outline)+
      path('M72 103C55 56 33 41 25 43C26 65 36 93 72 103',lo,'opacity=".53"')+
      stroke('M27 48Q42 56 57 83',hi,4)+
      path('M79 145Q29 157 22 192C41 202 74 190 81 173Q61 210 85 211Q111 205 113 185Q106 221 128 215Q143 207 130 171Z',fin,outline))+'</g>'
  }
  s+=path(shape,body,outline)
  s+='<g clip-path="url(#'+uid+'clip)">'
  if(a===0) s+=pair([[64,99,5],[76,89,4],[72,72,5],[56,123,3],[96,61,3],[73,143,4],[81,76,2],[95,96,3],[102,51,2]].map(([x,y,r])=>oval(x,y,r,r,lo,'opacity=".48"')).join(''))
  if(a===1) s+=pair(path('M47 58Q46 97 86 101Q62 79 72 40M79 37Q70 70 103 79Q89 53 102 33M34 112Q50 118 66 113Q47 132 32 131M35 151Q52 146 68 146Q56 159 41 166',lo,'opacity=".52"'))
  if(a===2) s+='<g opacity=".58">'+pair(stroke('M56 85Q66 110 78 91Q93 110 102 88M66 69Q78 93 88 74Q95 85 103 76M37 117Q49 137 60 118Q63 128 70 126',lo,4))+'</g>'
  if(b!==0) s+=oval(130,202,74,53,light,'opacity=".51"')
  s+=path(shape,'none','stroke="'+light+'" stroke-width="10" opacity=".37"')
  s+=oval(99,b===2?68:56,20,5,'#ffffff','opacity=".6" transform="rotate(-19 99 '+(b===2?68:56)+')"')
  s+='</g>'
  const eyeY=[120,127,134][b], pearlY=[85,84,95][b]
  // Pearls stay visible on the smallest field-note illustrations.
  for(let i=0;i<=t;i++) {
    const x=130+(i-t/2)*24,y=pearlY+Math.abs(i-t/2)*4
    s+=oval(x,y,11.3,11.3,ink)+oval(x,y,8.5,8.5,'#fffee3')+oval(x-2,y-2,4,4,'white')
  }
  s+='<g transform="translate(0 '+eyeY+')">'
  s+=pair(oval(79,17,13,6,a===1?'#e13f56':'#ff8585','opacity=".78"')+
      stroke('M73 17l2 -3M80 18l2 -3','#ffe6bf',1.6))
  s+='<g class="eyes">'+pair(
      oval(92,1,16,18.5,light)+oval(93,0,15.2,18.2,'#101837')+
      oval(94,5,12,11,'#284269')+oval(93,-2,13,14,'#10172f')+
      oval(88,-7,5.5,5.6,'#fff')+oval(100,5,2.9,2.8,'#d4fcff'))+'</g>'
  if(b===1) s+=path('M119 7Q130 10 141 7C141 25 119 25 119 7','#411633','stroke="#40152d" stroke-width="3"')+oval(130,16,6,3,'#ff8583')
  else s+=stroke(b===0?'M120 8Q130 20 140 8':'M115 6Q123 17 130 8Q136 17 145 6','#17223d',4)
  return s+'</g></svg>'
}
