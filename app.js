const canvas = document.querySelector('#photoCanvas');
const ctx = canvas.getContext('2d', { willReadFrequently: true });
const workspace = document.querySelector('#workspace');
const intro = document.querySelector('#intro');
const size = document.querySelector('#sampleSize');
let image = null, point = { x: .5, y: .5 };

for (const input of [document.querySelector('#cameraInput'), document.querySelector('#fileInput')]) {
  input.addEventListener('change', () => input.files[0] && loadImage(input.files[0]));
}
function loadImage(file) {
  const reader = new FileReader();
  reader.onload = () => { image = new Image(); image.onload = draw; image.src = reader.result; };
  reader.readAsDataURL(file); intro.classList.add('hidden'); workspace.classList.remove('hidden');
}
function draw() {
  const max = 1400, scale = Math.min(1, max / Math.max(image.naturalWidth, image.naturalHeight));
  canvas.width = Math.round(image.naturalWidth * scale); canvas.height = Math.round(image.naturalHeight * scale);
  ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
  const r = Math.min(canvas.width, canvas.height) * (+size.value / 100) / 2;
  const x = point.x * canvas.width, y = point.y * canvas.height;
  ctx.save(); ctx.beginPath(); ctx.arc(x,y,r,0,Math.PI*2); ctx.fillStyle='rgba(255,255,255,.14)'; ctx.fill(); ctx.lineWidth=3; ctx.strokeStyle='#fff'; ctx.setLineDash([8,5]); ctx.stroke(); ctx.restore();
  analyze(x,y,r);
}
function analyze(cx, cy, radius) {
  const { data, width, height } = ctx.getImageData(0,0,canvas.width,canvas.height); let r=0,g=0,b=0,n=0;
  const rr = radius * .84;
  for(let y=Math.max(0,Math.floor(cy-rr)); y<Math.min(height,Math.ceil(cy+rr)); y+=2) for(let x=Math.max(0,Math.floor(cx-rr)); x<Math.min(width,Math.ceil(cx+rr)); x+=2) {
    if((x-cx)**2+(y-cy)**2>rr**2) continue; const i=(y*width+x)*4, R=data[i],G=data[i+1],B=data[i+2];
    if(Math.max(R,G,B)>245 || Math.max(R,G,B)-Math.min(R,G,B)<6) continue; r+=R;g+=G;b+=B;n++;
  }
  if (!n) { r=g=b=210;n=1; } r=Math.round(r/n);g=Math.round(g/n);b=Math.round(b/n);
  const hex='#'+[r,g,b].map(v=>v.toString(16).padStart(2,'0')).join('').toUpperCase();
  const light=Math.round((.2126*r+.7152*g+.0722*b)/255*100);
  let label, desc;
  if(light>82){ label='Miel muy clara'; desc='Tono pálido, cercano a blanco o extra claro.'; }
  else if(light>68){ label='Miel clara'; desc='Tono dorado suave.'; }
  else if(light>52){ label='Ámbar claro'; desc='Dorado cálido y luminoso.'; }
  else if(light>36){ label='Ámbar'; desc='Tono miel intenso.'; }
  else { label='Ámbar oscuro'; desc='Tono profundo, cercano a oscuro.'; }
  document.querySelector('#swatch').style.background=hex; document.querySelector('#colorName').textContent=label; document.querySelector('#colorDescription').textContent=desc;
  document.querySelector('#hexValue').textContent=hex; document.querySelector('#rgbValue').textContent=`${r}, ${g}, ${b}`; document.querySelector('#lightValue').textContent=`${light}%`;
}
function move(e) { if(!image)return; const box=canvas.getBoundingClientRect(), p=e.touches?e.touches[0]:e; point={x:Math.max(0,Math.min(1,(p.clientX-box.left)/box.width)),y:Math.max(0,Math.min(1,(p.clientY-box.top)/box.height))}; draw(); }
canvas.addEventListener('pointerdown', move); canvas.addEventListener('pointermove', e=>{if(e.buttons)move(e)}); size.addEventListener('input',()=>{document.querySelector('#sampleSizeValue').value=`${size.value}%`;draw()});
document.querySelector('#reset').onclick=()=>{ image=null; workspace.classList.add('hidden'); intro.classList.remove('hidden'); document.querySelectorAll('input[type=file]').forEach(x=>x.value=''); };
document.querySelector('#copyColor').onclick=async e=>{ const value=document.querySelector('#hexValue').textContent; try{await navigator.clipboard.writeText(value);e.target.textContent='Copiado';setTimeout(()=>e.target.textContent='Copiar',1300)}catch{}};
if('serviceWorker' in navigator) navigator.serviceWorker.register('./service-worker.js');
