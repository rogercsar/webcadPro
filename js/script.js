// --- ESTADO GLOBAL ---
let chains = [], hostedObjs = [], texts = [], items = [], floors = [];
let canvas, ctx, uiStatus, width, height, camera = { x: 0, y: 0, zoom: 50, angle: 0, tilt: 1.0 };
let activeTool = 'SELECT'; 
let activeItemType = null, activeFloorType = null;
let activeChain = null, activeFloorRect = null;
let itemRotation = 0;
let mouse = { scX:0, scY:0, wX:0, wY:0 };

let isDragging = false, lastMouse = {x:0,y:0};
let selectedItemIndex = -1; 
let selectedHostedIndex = -1; 
let isMovingItem = false;
let isMovingHosted = false;

const keys = { Shift: false, Alt: false }, WALL_THICKNESS = 0.20, SNAP_PIXELS = 15;
const COLORS = { bg: '#1e1e1e', grid: '#2a2a2a', wall: '#999', dimLine: '#888', dimText: '#fff', itemFill: '#333' };
let options = { grid: true, dims: true };
let patterns = {};
let isCADInitialized = false;

// --- NAVEGAÇÃO ---
window.onload = function() { if(localStorage.getItem('webcad_user')) navigate('app-screen'); }
function navigate(id) { 
    document.querySelectorAll('.screen').forEach(s => { s.classList.remove('active'); s.style.display='none'; });
    const screen = document.getElementById(id); screen.style.display='flex';
    setTimeout(() => { screen.classList.add('active'); if(id==='app-screen'){ screen.style.display='block'; initCAD(); } }, 10);
}
function goToAuth() { navigate('auth-screen'); }
function handleAuth() { localStorage.setItem('webcad_user', 'ok'); navigate('app-screen'); showToast("Bem-vindo!", true); }

// --- MODAL ---
function openLogoutModal() { document.getElementById('modal-overlay').classList.add('open'); }
function closeModal() { document.getElementById('modal-overlay').classList.remove('open'); }
function confirmLogout() { localStorage.removeItem('webcad_user'); closeModal(); navigate('landing-screen'); }

// --- UI HELPERS ---
function showToast(msg, isSuccess = false) {
    const t = document.getElementById('toast');
    document.getElementById('toast-msg').innerText = msg;
    if(isSuccess) t.classList.add('success'); else t.classList.remove('success');
    t.classList.add('visible');
    setTimeout(() => t.classList.remove('visible'), 3000);
}

function updateUI(activeId) {
    document.querySelectorAll('.btn').forEach(b => b.classList.remove('active'));
    let btnId = '';
    const map = {
        'SELECT': 'btnSelect', 'WALL':'btnWall','TEXT':'btnText','ERASER':'btnEraser',
        'DOOR':'btnDoor','WINDOW':'btnWindow','OUTLET':'btnOutlet','ARCH':'btnArch',
        'WOOD':'btnFloorWood','TILE':'btnFloorTile','TOILET':'btnToilet','SINK_BATH':'btnSinkBath',
        'SHOWER':'btnShower','STOVE':'btnStove','FRIDGE':'btnFridge','SINK_KITCHEN':'btnSink',
        'WASHER':'btnWasher','BED':'btnBed','WARDROBE':'btnWardrobe','SOFA':'btnSofa',
        'TV':'btnTv','TABLE':'btnTable'
    };
    if(map[activeId]) btnId = map[activeId];
    if(document.getElementById(btnId)) document.getElementById(btnId).classList.add('active');
    
    if(options.grid) document.getElementById('btnGrid').classList.add('active'); 
    if(options.dims) document.getElementById('btnDims').classList.add('active');
    
    let msg = `Modo: ${activeId}`;
    if(activeTool === 'SELECT') msg = "Selecionar (Arraste para mover, R para girar)";
    if(activeTool === 'FLOOR') msg = "Arraste para criar Piso";
    if(activeTool === 'ITEM') msg = `Posicionar: ${activeId} (R gira)`;
    
    uiStatus.innerText = msg;
    uiStatus.style.background = activeTool==='ERASER'?'#d13438':'#007acc';
}

// --- CORE ---
function initCAD() {
    canvas = document.getElementById('cadCanvas'); ctx = canvas.getContext('2d'); uiStatus = document.getElementById('statusBadge');
    createPatterns();
    resizeCanvas(); window.addEventListener('resize', resizeCanvas);
    if(!isCADInitialized) { loadLocal(); setupCADEvents(); draw(); isCADInitialized = true; }
    updateUI(activeTool);
}
function resizeCanvas() { width=canvas.width=innerWidth; height=canvas.height=innerHeight; }

function createPatterns() {
    const cWood=document.createElement('canvas');cWood.width=64;cWood.height=64;const ctxW=cWood.getContext('2d');ctxW.fillStyle='#4a3b2a';ctxW.fillRect(0,0,64,64);ctxW.strokeStyle='#5c4a35';ctxW.beginPath();for(let i=0;i<64;i+=8){ctxW.moveTo(0,i);ctxW.lineTo(64,i);}ctxW.stroke();patterns.WOOD=ctx.createPattern(cWood,'repeat');
    const cTile=document.createElement('canvas');cTile.width=40;cTile.height=40;const ctxT=cTile.getContext('2d');ctxT.fillStyle='#333';ctxT.fillRect(0,0,40,40);ctxT.strokeStyle='#444';ctxT.strokeRect(0,0,40,40);patterns.TILE=ctx.createPattern(cTile,'repeat');
}

// --- CAMERA ACTIONS (NOVO) ---
function camAction(action) {
    if(action==='left') camera.angle += 0.1;
    if(action==='right') camera.angle -= 0.1;
    if(action==='up') camera.tilt = Math.max(0.1, camera.tilt - 0.1);
    if(action==='down') camera.tilt = Math.min(1.0, camera.tilt + 0.1);
    if(action==='reset') { camera.angle = 0; camera.tilt = 1.0; camera.zoom = 50; camera.x = 0; camera.y = 0; }
}

// --- EXPORT & PRINT ---
function printProject() { window.print(); }
function exportDXF() {
    let dxf = "0\nSECTION\n2\nENTITIES\n";
    chains.forEach(chain => { for(let i=0; i<chain.length-1; i++) { dxf += "0\nLINE\n8\nPAREDES\n10\n"+chain[i].x+"\n20\n"+chain[i].y+"\n30\n0.0\n11\n"+chain[i+1].x+"\n21\n"+chain[i+1].y+"\n31\n0.0\n"; } });
    items.forEach(item => { dxf += "0\nCIRCLE\n8\nMOVEIS\n10\n"+item.x+"\n20\n"+item.y+"\n30\n0.0\n40\n0.5\n"; });
    dxf += "0\nENDSEC\n0\nEOF";
    const blob = new Blob([dxf], { type: 'application/dxf' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `planta_${Date.now()}.dxf`;
    document.body.appendChild(a); a.click(); document.body.removeChild(a); showToast("DXF Gerado!", true);
}

// --- MATH ---
function rotatePoint(px,py,cx,cy,a) { const c=Math.cos(a),s=Math.sin(a); return {x:cx+(px-cx)*c-(py-cy)*s, y:cy+(px-cx)*s+(py-cy)*c}; }
function toScreen(wx,wy) { const cx=width/2,cy=height/2, x=(wx*camera.zoom)+camera.x+cx, y=(wy*camera.zoom)+camera.y+cy, r=rotatePoint(x,y,cx,cy,camera.angle); return {x:r.x, y:cy+(r.y-cy)*camera.tilt}; }
function toWorld(sx,sy) { const cx=width/2,cy=height/2, uy=cy+(sy-cy)/camera.tilt, r=rotatePoint(sx,uy,cx,cy,-camera.angle); return {x:(r.x-cx-camera.x)/camera.zoom, y:(r.y-cy-camera.y)/camera.zoom}; }
function dist(p1,p2) { if(!p1||!p2||p1.x===undefined||p1.y===undefined||p2.x===undefined||p2.y===undefined||isNaN(p1.x)||isNaN(p1.y)||isNaN(p2.x)||isNaN(p2.y)) return Infinity; return Math.hypot(p2.x-p1.x, p2.y-p1.y); }
function getSnapPoint(wx, wy) { let best={x:wx,y:wy}, min=SNAP_PIXELS/camera.zoom; chains.forEach(ch=>ch.forEach(p=>{if(dist({x:wx,y:wy},p)<min)best={x:p.x,y:p.y}})); return best; }
function applyOrtho(p1, p2) { return Math.abs(p2.x-p1.x)>Math.abs(p2.y-p1.y)?{x:p2.x,y:p1.y}:{x:p1.x,y:p2.y}; }
function getClosestWall(wx, wy) { if(!Array.isArray(chains)||wx===undefined||wy===undefined||isNaN(wx)||isNaN(wy))return null; let best=null, min=0.5; chains.forEach((ch, ci)=>{if(!Array.isArray(ch))return;for(let i=0;i<ch.length-1;i++){const p1=ch[i],p2=ch[i+1];if(!p1||!p2||p1.x===undefined||p1.y===undefined||p2.x===undefined||p2.y===undefined)continue;const dx=p2.x-p1.x,dy=p2.y-p1.y,l2=dx*dx+dy*dy;if(l2===0||isNaN(l2))continue;let t=((wx-p1.x)*dx+(wy-p1.y)*dy)/l2;t=Math.max(0,Math.min(1,isNaN(t)?0.5:t));const d=dist({x:wx,y:wy},{x:p1.x+t*dx,y:p1.y+t*dy});if(d<min){min=d;best={chainIdx:ci,segIdx:i,t:t,p1,p2};}}}); return best; }
function getClosestItemIndex(wx, wy) { const t=0.5; for(let i=0;i<items.length;i++) if(dist({x:wx, y:wy}, items[i]) < t) return i; return -1;}

// --- RENDER ---
function draw() {
    if(!document.getElementById('app-screen').classList.contains('active')){requestAnimationFrame(draw);return;}
    ctx.fillStyle=COLORS.bg; ctx.fillRect(0,0,width,height); if(options.grid) drawGrid();

    floors.forEach(f => drawFloorRect(f));
    if(activeTool === 'FLOOR' && activeFloorRect) drawFloorRect(activeFloorRect, true);

    chains.forEach(chain => drawChain(chain, false));
    if(activeChain) { let snap = getSnapPoint(mouse.wX, mouse.wY); if(keys.Shift && activeChain.length) snap = applyOrtho(activeChain[activeChain.length-1], snap); drawChain([...activeChain, snap], true); }

    hostedObjs.forEach((o, idx) => { let isSelected = (activeTool === 'SELECT' && selectedHostedIndex === idx); drawHosted(o, isSelected); });
    if(['DOOR','WINDOW','ARCH','OUTLET'].includes(activeTool)) { const w = getClosestWall(mouse.wX, mouse.wY); if(w) { drawHosted({type:activeTool, chainIdx:null, p1:w.p1, p2:w.p2, t:w.t, isPreview:true}); canvas.style.cursor='copy'; } }

    items.forEach((item, idx) => { if(isMovingItem && idx === selectedItemIndex) return; let isSelected = (activeTool === 'SELECT' && selectedItemIndex === idx && !isMovingItem); drawItem(item, isSelected); });
    if(activeTool === 'ITEM' && activeItemType) { drawItem({ type: activeItemType, x: mouse.wX, y: mouse.wY, rotation: itemRotation, isPreview: true }); const sc = toScreen(mouse.wX, mouse.wY); ctx.fillStyle="white"; ctx.font="12px sans-serif"; ctx.fillText("R gira", sc.x, sc.y-40); } 
    else if (activeTool === 'SELECT' && isMovingItem && selectedItemIndex !== -1) { const item = items[selectedItemIndex]; drawItem({ type: item.type, x: mouse.wX, y: mouse.wY, rotation: item.rotation, isPreview: true }); }

    if(options.dims) { chains.forEach(chain => drawChainDimensions(chain)); if(activeChain) drawChainDimensions([...activeChain, getSnapPoint(mouse.wX, mouse.wY)]); }
    ctx.fillStyle='#fff'; ctx.font='14px sans-serif'; ctx.textAlign='center'; ctx.textBaseline='middle'; texts.forEach(t => { const sc=toScreen(t.x,t.y); ctx.fillText(t.content, sc.x, sc.y); });
    requestAnimationFrame(draw);
}

// DRAW HELPER
function drawFloorRect(f, isPreview) { const worldP = [{x:f.x1,y:f.y1}, {x:f.x2,y:f.y1}, {x:f.x2,y:f.y2}, {x:f.x1,y:f.y2}]; const sc = worldP.map(p => toScreen(p.x, p.y)); ctx.save(); ctx.beginPath(); ctx.moveTo(sc[0].x, sc[0].y); ctx.lineTo(sc[1].x, sc[1].y); ctx.lineTo(sc[2].x, sc[2].y); ctx.lineTo(sc[3].x, sc[3].y); ctx.closePath(); if (patterns[f.type]) ctx.fillStyle = patterns[f.type]; else ctx.fillStyle = 'rgba(100, 100, 100, 0.5)'; ctx.globalAlpha = isPreview ? 0.5 : 1.0; ctx.fill(); ctx.lineWidth = 1; ctx.strokeStyle = isPreview ? '#0f0' : 'rgba(255,255,255,0.2)'; ctx.stroke(); ctx.restore(); }
function drawItem(item, isSelected) { const sc = toScreen(item.x, item.y); ctx.save(); ctx.translate(sc.x, sc.y); ctx.rotate(item.rotation + camera.angle); ctx.scale(1, camera.tilt); const line = item.isPreview ? '#0f0' : (isSelected ? '#007acc' : '#fff'); ctx.fillStyle = COLORS.itemFill; ctx.strokeStyle = line; ctx.lineWidth = isSelected ? 3 : 2; const z = camera.zoom; switch(item.type) { case 'TOILET': ctx.fillStyle='#ccc'; ctx.fillRect(-0.25*z,-0.35*z,0.5*z,0.2*z); ctx.strokeRect(-0.25*z,-0.35*z,0.5*z,0.2*z); ctx.beginPath(); ctx.ellipse(0,0.1*z,0.2*z,0.25*z,0,0,Math.PI*2); ctx.fill(); ctx.stroke(); break; case 'SINK_BATH': ctx.fillRect(-0.3*z,-0.25*z,0.6*z,0.5*z); ctx.strokeRect(-0.3*z,-0.25*z,0.6*z,0.5*z); ctx.fillStyle='#eee'; ctx.beginPath(); ctx.ellipse(0,0,0.2*z,0.15*z,0,0,Math.PI*2); ctx.fill(); ctx.stroke(); break; case 'SHOWER': ctx.strokeStyle='#87CEEB'; ctx.strokeRect(-0.45*z,-0.45*z,0.9*z,0.9*z); ctx.beginPath(); ctx.moveTo(-0.45*z,-0.45*z); ctx.lineTo(0.45*z,0.45*z); ctx.moveTo(0.45*z,-0.45*z); ctx.lineTo(-0.45*z,0.45*z); ctx.stroke(); break; case 'BED': ctx.fillStyle='#333'; ctx.fillRect(-0.7*z,-0.95*z,1.4*z,1.9*z); ctx.strokeRect(-0.7*z,-0.95*z,1.4*z,1.9*z); ctx.fillStyle='#555'; ctx.fillRect(-0.6*z,-0.85*z,0.5*z,0.3*z); ctx.strokeRect(-0.6*z,-0.85*z,0.5*z,0.3*z); ctx.fillRect(0.1*z,-0.85*z,0.5*z,0.3*z); ctx.strokeRect(0.1*z,-0.85*z,0.5*z,0.3*z); break; case 'WARDROBE': ctx.fillRect(-1.0*z,-0.3*z,2.0*z,0.6*z); ctx.strokeRect(-1.0*z,-0.3*z,2.0*z,0.6*z); ctx.beginPath(); ctx.moveTo(0,-0.3*z); ctx.lineTo(0,0.3*z); ctx.stroke(); break; case 'SOFA': ctx.fillRect(-1.1*z,-0.45*z,2.2*z,0.9*z); ctx.strokeRect(-1.1*z,-0.45*z,2.2*z,0.9*z); ctx.fillStyle='#444'; ctx.fillRect(-1.1*z,-0.45*z,0.3*z,0.9*z); ctx.strokeRect(-1.1*z,-0.45*z,0.3*z,0.9*z); ctx.fillRect(0.8*z,-0.45*z,0.3*z,0.9*z); ctx.strokeRect(0.8*z,-0.45*z,0.3*z,0.9*z); ctx.fillRect(-1.1*z,-0.45*z,2.2*z,0.3*z); ctx.strokeRect(-1.1*z,-0.45*z,2.2*z,0.3*z); break; case 'TV': ctx.fillStyle='#222'; ctx.fillRect(-0.8*z,-0.2*z,1.6*z,0.4*z); ctx.strokeRect(-0.8*z,-0.2*z,1.6*z,0.4*z); ctx.fillStyle='#000'; ctx.fillRect(-0.7*z,-0.05*z,1.4*z,0.1*z); break; case 'TABLE': ctx.fillStyle='#5a3e2b'; ctx.fillRect(-0.8*z,-0.45*z,1.6*z,0.9*z); ctx.strokeRect(-0.8*z,-0.45*z,1.6*z,0.9*z); ctx.fillStyle='#444'; ctx.fillRect(-0.6*z,-0.65*z,0.4*z,0.2*z); ctx.fillRect(0.2*z,-0.65*z,0.4*z,0.2*z); ctx.fillRect(-0.6*z,0.45*z,0.4*z,0.2*z); ctx.fillRect(0.2*z,0.45*z,0.4*z,0.2*z); break; case 'STOVE': ctx.fillStyle='#ddd'; ctx.fillRect(-0.3*z,-0.3*z,0.6*z,0.6*z); ctx.strokeRect(-0.3*z,-0.3*z,0.6*z,0.6*z); ctx.beginPath(); ctx.arc(-0.15*z,-0.15*z,0.08*z,0,7); ctx.stroke(); ctx.beginPath(); ctx.arc(0.15*z,-0.15*z,0.08*z,0,7); ctx.stroke(); ctx.beginPath(); ctx.arc(-0.15*z,0.15*z,0.08*z,0,7); ctx.stroke(); ctx.beginPath(); ctx.arc(0.15*z,0.15*z,0.08*z,0,7); ctx.stroke(); break; case 'FRIDGE': ctx.fillStyle='#fff'; ctx.fillRect(-0.35*z,-0.35*z,0.7*z,0.7*z); ctx.strokeRect(-0.35*z,-0.35*z,0.7*z,0.7*z); ctx.beginPath(); ctx.moveTo(-0.35*z,-0.35*z); ctx.lineTo(0.35*z,0.35*z); ctx.stroke(); break; case 'SINK_KITCHEN': ctx.fillRect(-0.6*z,-0.3*z,1.2*z,0.6*z); ctx.strokeRect(-0.6*z,-0.3*z,1.2*z,0.6*z); ctx.fillStyle='#ccc'; ctx.fillRect(-0.2*z,-0.2*z,0.5*z,0.4*z); ctx.strokeRect(-0.2*z,-0.2*z,0.5*z,0.4*z); ctx.beginPath(); ctx.arc(-0.4*z,0,0.05*z,0,7); ctx.stroke(); break; case 'WASHER': ctx.fillRect(-0.3*z,-0.3*z,0.6*z,0.6*z); ctx.strokeRect(-0.3*z,-0.3*z,0.6*z,0.6*z); ctx.beginPath(); ctx.arc(0,0,0.2*z,0,7); ctx.stroke(); break; } ctx.restore(); }
function drawChain(p,i){if(p.length<2)return;const s=p.map(x=>toScreen(x.x,x.y));ctx.beginPath();ctx.moveTo(s[0].x,s[0].y);for(let k=1;k<s.length;k++){if(p[k].arcControl){const scControl=toScreen(p[k].arcControl.x,p[k].arcControl.y);ctx.quadraticCurveTo(scControl.x,scControl.y,s[k].x,s[k].y);}else{ctx.lineTo(s[k].x,s[k].y);}}ctx.lineWidth=WALL_THICKNESS*camera.zoom;ctx.strokeStyle=i?COLORS.wall:COLORS.wall;if(i)ctx.strokeStyle='#666';ctx.stroke();ctx.lineWidth=1;ctx.strokeStyle='#555';ctx.stroke();}
function drawHosted(o,isSelected){if(!o)return;let p1,p2,t;if(o.isPreview){p1=o.p1;p2=o.p2;t=o.t;}else{if(o.chainIdx===undefined||o.segIdx===undefined)return;const ch=chains[o.chainIdx];if(!ch||!Array.isArray(ch)||o.segIdx<0||o.segIdx>=ch.length-1)return;p1=ch[o.segIdx];p2=ch[o.segIdx+1];t=o.t;}if(!p1||!p2||p1.x===undefined||p1.y===undefined||p2.x===undefined||p2.y===undefined||isNaN(p1.x)||isNaN(p1.y)||isNaN(p2.x)||isNaN(p2.y))return;if(t===undefined||isNaN(t))t=0.5;const cx=p1.x+(p2.x-p1.x)*t,cy=p1.y+(p2.y-p1.y)*t;const dx=p2.x-p1.x,dy=p2.y-p1.y,len=Math.hypot(dx,dy);if(len===0||isNaN(len))return;const ux=dx/len,uy=dy/len;let nx=-uy,ny=ux;if(o.isFlipped){nx=-nx;ny=-ny;}const objSize=o.type==='OUTLET'?0.3:1.0;const half=objSize/2;const scS=toScreen(cx-ux*half,cy-uy*half),scE=toScreen(cx+ux*half,cy+uy*half);const strokeColor=isSelected?'#007acc':(o.isPreview?'lime':'gold');const winColor=isSelected?'#007acc':'#87CEEB';if(o.type!=='OUTLET'){ctx.beginPath();ctx.moveTo(scS.x,scS.y);ctx.lineTo(scE.x,scE.y);ctx.lineWidth=(WALL_THICKNESS*camera.zoom)+1;ctx.strokeStyle=COLORS.bg;ctx.stroke();}const scC=toScreen(cx,cy);if(o.type==='DOOR'){const tip={x:cx-ux*half+nx,y:cy-uy*half+ny},scTip=toScreen(tip.x,tip.y);ctx.beginPath();ctx.moveTo(scS.x,scS.y);ctx.lineTo(scTip.x,scTip.y);ctx.lineWidth=3;ctx.strokeStyle=strokeColor;ctx.stroke();ctx.beginPath();ctx.moveTo(scTip.x,scTip.y);const mid=toScreen(cx-ux*half+(nx+ux)*0.7,cy-uy*half+(ny+uy)*0.7);ctx.quadraticCurveTo(mid.x,mid.y,scE.x,scE.y);ctx.lineWidth=1;ctx.strokeStyle='#fff';ctx.setLineDash([3,3]);ctx.stroke();ctx.setLineDash([]);}else if(o.type==='WINDOW'){ctx.beginPath();ctx.moveTo(scS.x,scS.y);ctx.lineTo(scE.x,scE.y);ctx.lineWidth=4;ctx.strokeStyle=winColor;ctx.stroke();}else if(o.type==='ARCH'){ctx.lineWidth=1;ctx.strokeStyle='#ccc';ctx.setLineDash([3,3]);ctx.beginPath();ctx.moveTo(scS.x,scS.y);ctx.lineTo(scE.x,scE.y);ctx.stroke();ctx.setLineDash([]);}else if(o.type==='OUTLET'){const scOff=toScreen(cx+nx*(WALL_THICKNESS/3),cy+ny*(WALL_THICKNESS/3));ctx.fillStyle=o.isPreview?'lime':'#ff5722';ctx.beginPath();ctx.arc(scOff.x,scOff.y,4,0,7);ctx.fill();}}
function drawChainDimensions(points){ctx.fillStyle=COLORS.dimText;ctx.strokeStyle=COLORS.dimLine;ctx.font='12px sans-serif';ctx.textAlign='center';ctx.textBaseline='bottom';for(let i=0;i<points.length-1;i++){const d=dist(points[i],points[i+1]);if(d<0.1)continue;const mid={x:(points[i].x+points[i+1].x)/2,y:(points[i].y+points[i+1].y)/2};const scMid=toScreen(mid.x,mid.y);ctx.save();const scP1=toScreen(points[i].x,points[i].y),scP2=toScreen(points[i+1].x,points[i+1].y);const angle=Math.atan2(scP2.y-scP1.y,scP2.x-scP1.x);ctx.translate(scMid.x,scMid.y);ctx.rotate(angle);if(Math.abs(angle)>Math.PI/2)ctx.rotate(Math.PI);ctx.translate(0,-10);ctx.fillText(d.toFixed(2)+'m',0,0);ctx.restore();}}
function drawGrid(){const cx=width/2,cy=height/2,range=Math.ceil(width/camera.zoom/2)+2,cw=toWorld(cx,cy),sx=Math.floor(cw.x-range),ex=Math.floor(cw.x+range),sy=Math.floor(cw.y-range),ey=Math.floor(cw.y+range);ctx.lineWidth=1;ctx.strokeStyle=COLORS.grid;ctx.beginPath();for(let x=sx;x<=ex;x++){const p1=toScreen(x,sy),p2=toScreen(x,ey);ctx.moveTo(p1.x,p1.y);ctx.lineTo(p2.x,p2.y);}for(let y=sy;y<=ey;y++){const p1=toScreen(sx,y),p2=toScreen(ex,y);ctx.moveTo(p1.x,p1.y);ctx.lineTo(p2.x,p2.y);}ctx.stroke();}

function setTool(name) { activeTool = name; activeChain = null; activeItemType = null; activeFloorType=null; selectedItemIndex = -1; selectedHostedIndex = -1; updateUI(name); }
function setItemTool(type) { activeTool = 'ITEM'; activeItemType = type; itemRotation = 0; updateUI(type); }
function setFloorTool(type) { activeTool = 'FLOOR'; activeFloorType = type; activeFloorRect = null; updateUI(type); }
function toggleOption(opt){options[opt]=!options[opt];updateUI(activeTool);}

// --- EVENTS ---
function setupCADEvents() {
    canvas.addEventListener('mousedown', e => {
        isDragging=true; lastMouse={x:e.clientX,y:e.clientY}; if(e.altKey||e.button===1)return; if(e.button!==0)return;
        
        if(activeTool === 'SELECT') {
            const sel = getSelection(mouse.wX, mouse.wY);
            if(sel) {
                if(sel.type === 'ITEM') { selectedItemIndex = sel.index; selectedHostedIndex = -1; isMovingItem = true; } 
                else if(sel.type === 'HOSTED') { selectedHostedIndex = sel.index; selectedItemIndex = -1; isMovingHosted = true; }
                return;
            }
            selectedItemIndex = -1; selectedHostedIndex = -1;
        }

        if(activeTool==='ERASER'){
            for(let i=0; i<floors.length; i++){ const f = floors[i]; if(mouse.wX >= Math.min(f.x1,f.x2) && mouse.wX <= Math.max(f.x1,f.x2) && mouse.wY >= Math.min(f.y1,f.y2) && mouse.wY <= Math.max(f.y1,f.y2)) { floors.splice(i,1); saveLocal(); return; } }
            const sel = getSelection(mouse.wX, mouse.wY);
            if(sel) {
                if(sel.type === 'ITEM') { items.splice(sel.index,1); saveLocal(); return; }
                if(sel.type === 'HOSTED') { hostedObjs.splice(sel.index,1); saveLocal(); return; }
            }
            for(let i=0;i<texts.length;i++) if(dist({x:mouse.wX,y:mouse.wY},texts[i])<0.5) { texts.splice(i,1); saveLocal(); return; }
            const w=getClosestWall(mouse.wX,mouse.wY); if(w) { chains.splice(w.chainIdx, 1); hostedObjs = hostedObjs.filter(o => o.chainIdx !== w.chainIdx); hostedObjs.forEach(o => { if(o.chainIdx > w.chainIdx) o.chainIdx--; }); saveLocal(); }
            return;
        }

        if(activeTool==='FLOOR'){ activeFloorRect = { x1: mouse.wX, y1: mouse.wY, x2: mouse.wX, y2: mouse.wY, type: activeFloorType }; return; }
        if(activeTool==='ITEM' && activeItemType) { items.push({ type: activeItemType, x: mouse.wX, y: mouse.wY, rotation: itemRotation }); saveLocal(); return; }
        if(activeTool==='WALL'){let p=getSnapPoint(mouse.wX,mouse.wY);if(keys.Shift&&activeChain)p=applyOrtho(activeChain[activeChain.length-1],p);if(!activeChain)activeChain=[p];else activeChain.push(p);}
        else if(activeTool==='TEXT'){const t=prompt("Texto:","Sala");if(t){texts.push({x:mouse.wX,y:mouse.wY,content:t});setTool('WALL');saveLocal();}}
        else if(['DOOR','WINDOW','OUTLET'].includes(activeTool)){const w=getClosestWall(mouse.wX,mouse.wY);if(w){hostedObjs.push({type:activeTool,chainIdx:w.chainIdx,segIdx:w.segIdx,t:w.t, isFlipped:false});saveLocal();}}
    });

    canvas.addEventListener('mousemove', e => {
        mouse.scX=e.clientX;mouse.scY=e.clientY;mouse.wX=toWorld(e.clientX,e.clientY).x;mouse.wY=toWorld(e.clientX,e.clientY).y;
        
        if (activeTool === 'SELECT' && isMovingItem && selectedItemIndex !== -1) { items[selectedItemIndex].x = mouse.wX; items[selectedItemIndex].y = mouse.wY; return; }
        if (activeTool === 'SELECT' && isMovingHosted && selectedHostedIndex !== -1) {
            const o = hostedObjs[selectedHostedIndex]; const ch = chains[o.chainIdx];
            const p1 = ch[o.segIdx]; const p2 = ch[o.segIdx+1]; const dx = p2.x - p1.x; const dy = p2.y - p1.y;
            const l2 = dx*dx + dy*dy; let t = ((mouse.wX - p1.x)*dx + (mouse.wY - p1.y)*dy) / l2; o.t = Math.max(0, Math.min(1, t)); return;
        }

        if(isDragging && activeTool === 'FLOOR' && activeFloorRect) { let p = getSnapPoint(mouse.wX, mouse.wY); activeFloorRect.x2 = p.x; activeFloorRect.y2 = p.y; }
        else if(isDragging&&(e.altKey||e.button===1)){camera.x+=e.clientX-lastMouse.x;camera.y+=e.clientY-lastMouse.y;}
        else if(isDragging&&keys.Alt){camera.angle+=(e.clientX-lastMouse.x)*0.01;}
        lastMouse={x:e.clientX,y:e.clientY};
    });

    canvas.addEventListener('mouseup', () => { 
        if(activeTool === 'FLOOR' && activeFloorRect) { if(Math.abs(activeFloorRect.x1 - activeFloorRect.x2) > 0.1) { floors.push(activeFloorRect); saveLocal(); } activeFloorRect = null; } 
        if(isMovingItem) { isMovingItem = false; saveLocal(); }
        if(isMovingHosted) { isMovingHosted = false; saveLocal(); }
        isDragging = false; 
    });

    window.addEventListener('keydown',e=>{ 
        if(e.key==='Shift')keys.Shift=true;if(e.key==='Alt')keys.Alt=true;if(e.key==='Escape'){activeChain=null;activeFloorRect=null; setTool('SELECT');} 
        if(e.key.toLowerCase()==='w')setTool('WALL'); 
        if (e.key === 'ArrowUp' && e.shiftKey) camera.tilt = Math.max(0.1, camera.tilt - 0.05);
        if (e.key === 'ArrowDown' && e.shiftKey) camera.tilt = Math.min(1.0, camera.tilt + 0.05);
    });
    window.addEventListener('keyup',e=>{if(e.key==='Shift')keys.Shift=false;if(e.key==='Alt')keys.Alt=false;});
    canvas.addEventListener('wheel',e=>{e.preventDefault();camera.zoom*=Math.exp(e.deltaY<0?0.1:-0.1);});
}

function getClosestItem(wx, wy) { const sel = getSelection(wx, wy); if(sel) return sel; return null; }
function getSelection(wx, wy) {
    const t = 0.5;
    for(let i=0;i<items.length;i++) if(dist({x:wx, y:wy}, items[i]) < t) return {type:'ITEM', index:i}; 
    for(let i=0; i<hostedObjs.length; i++) {
        const o = hostedObjs[i]; const ch = chains[o.chainIdx]; if(!ch) continue;
        const p1=ch[o.segIdx], p2=ch[o.segIdx+1];
        const ox = p1.x+(p2.x-p1.x)*o.t, oy = p1.y+(p2.y-p1.y)*o.t;
        if(dist({x:wx, y:wy}, {x:ox, y:oy}) < t) return {type:'HOSTED', index:i};
    }
    return null;
}

function saveLocal(){ 
    const titleBlock = { project: document.getElementById('tb-project').value, author: document.getElementById('tb-author').value, date: document.getElementById('tb-date').value };
    localStorage.setItem('webcad_autosave',JSON.stringify({chains,hostedObjs,texts,items,floors,camera, titleBlock})); 
}
function loadLocal(){
    const s=localStorage.getItem('webcad_autosave');
    if(s){try{
        const d=JSON.parse(s);
        chains=Array.isArray(d.chains)?d.chains:[];
        hostedObjs=Array.isArray(d.hostedObjs)?d.hostedObjs:[];
        texts=Array.isArray(d.texts)?d.texts:[];
        items=Array.isArray(d.items)?d.items:[];
        floors=Array.isArray(d.floors)?d.floors:[];
        if(d.camera)camera=d.camera;
        if(d.titleBlock) { document.getElementById('tb-project').value = d.titleBlock.project || ''; document.getElementById('tb-author').value = d.titleBlock.author || ''; document.getElementById('tb-date').value = d.titleBlock.date || ''; }
    }catch(e){}}
}
function saveProject(){saveLocal(); showToast("Projeto Salvo!", true);}
function clearProject(){if(confirm("Deseja apagar tudo?")){chains=[];hostedObjs=[];items=[];floors=[];texts=[];saveLocal();showToast("Novo Projeto Iniciado");}}