const express = require('express');
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

const app = express();
const PORT = process.env.PORT || 3000;
const HOST = process.env.HOST || '0.0.0.0';
const HOME = path.join(__dirname, 'home');
const TRASH_DIR = path.join(HOME, '.trash');
const DATA_DIR = path.join(__dirname, 'data');
const STATE_FILE = path.join(DATA_DIR, 'state.json');

for (const d of [HOME, TRASH_DIR, DATA_DIR,
  path.join(HOME,'Documents'), path.join(HOME,'Desktop'), path.join(HOME,'Downloads'),
  path.join(HOME,'Pictures'), path.join(HOME,'Music')]) fs.mkdirSync(d, {recursive:true});

// ---------- PNG generator (real images for Preview/Photos) ----------
function crc32(buf){let t=[];for(let n=0;n<256;n++){let c=n;for(let k=0;k<8;k++)c=c&1?0xedb88320^(c>>>1):c>>>1;t[n]=c>>>0}let crc=0xffffffff;for(let i=0;i<buf.length;i++)crc=t[(crc^buf[i])&0xff]^(crc>>>8);return (crc^0xffffffff)>>>0}
function chunk(type,data){const len=Buffer.alloc(4);len.writeUInt32BE(data.length);const body=Buffer.concat([Buffer.from(type),data]);const crc=Buffer.alloc(4);crc.writeUInt32BE(crc32(body));return Buffer.concat([len,body,crc])}
function makePNG(w,h,c1,c2,c3){
  const raw=Buffer.alloc(h*(1+w*3));let p=0;
  for(let y=0;y<h;y++){raw[p++]=0;for(let x=0;x<w;x++){
    const t=x/w,s=y/h;
    let r=Math.round(c1[0]+(c2[0]-c1[0])*t+(c3[0]-c1[0])*s*0.4);
    let g=Math.round(c1[1]+(c2[1]-c1[1])*t+(c3[1]-c1[1])*s*0.4);
    let b=Math.round(c1[2]+(c2[2]-c1[2])*t+(c3[2]-c1[2])*s*0.4);
    const sun=Math.hypot(x-w*0.72,y-h*0.32);
    if(sun<44){r=255;g=235;b=180}
    if(y>h*0.78 && Math.sin(x*0.05+y*0.3)>0.6){r=Math.max(0,r-70);g=Math.max(0,g-70);b=Math.max(0,b-50)}
    raw[p++]=Math.max(0,Math.min(255,r));raw[p++]=Math.max(0,Math.min(255,g));raw[p++]=Math.max(0,Math.min(255,b));
  }}
  const ihdr=Buffer.alloc(13);ihdr.writeUInt32BE(w,0);ihdr.writeUInt32BE(h,4);ihdr[8]=8;ihdr[9]=2;
  return Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',ihdr),chunk('IDAT',zlib.deflateSync(raw)),chunk('IEND',Buffer.alloc(0))]);
}
function seed(){
  const pics=[['sunset.png',[255,110,60],[255,180,90],[120,60,180]],['ocean.png',[20,140,220],[60,200,230],[10,60,140]],['meadow.png',[90,200,120],[200,230,140],[40,120,60]],['dusk.png',[60,50,140],[180,90,170],[255,140,90]]];
  for(const [n,a,b,c] of pics){const f=path.join(HOME,'Pictures',n);if(!fs.existsSync(f))fs.writeFileSync(f,makePNG(640,400,a,b,c));}
  const files={
    'Documents/Welcome to OpenOS.txt':'Welcome to OpenOS\n==================\n\nThis is your home folder, served by a real backend API.\n\nTry:\n- Drag windows by their title bars\n- Resize from any edge or corner\n- Press Cmd/Ctrl+Space for Spotlight\n- Right-click the desktop and files\n- Open Terminal in the Dock and type "help"\n\nFiles you create here persist on the server.\n',
    'Documents/Meeting Notes.txt':'Design review — Tuesday 10:00\n- Ship the new Dock magnification\n- Window animations at 60fps\n- Remember: deploy before Friday\n',
    'Desktop/Hello Shortcut.txt':'Double-click me in Finder to open.\nRight-click me for the context menu.\n',
    'Welcome.txt':'OpenOS home directory.\nBrowse with Finder, open images in Preview, view photos in Photos.\n',
    'Music/README.txt':'Your music library lives here in spirit.\nOpen the Music app to see the player.\n'
  };
  for(const [rel,content] of Object.entries(files)){const f=path.join(HOME,rel);if(!fs.existsSync(f))fs.writeFileSync(f,content);}
}
seed();

// ---------- Security: path allow-list ----------
const SYSTEM_PREFIXES = ['/etc','/root','/proc','/sys','/dev','/bin','/sbin','/usr','/var','/boot','/lib','/opt','/shadow'];
function resolveInside(rawPath){
  // returns {abs, rel} or {error,status}
  let p = decodeURIComponent(String(rawPath||'/')).replace(/\\/g,'/');
  if(p.includes('\0')) return {error:'bad path',status:400};
  // Absolute system paths outside the virtual home => 403 (incl. /etc/shadow probe)
  for(const pre of SYSTEM_PREFIXES){ if(p===pre || p.startsWith(pre+'/')) return {error:'Forbidden: outside allow-list',status:403}; }
  if(!p.startsWith('/')) p='/'+p;
  const rel = p.replace(/^\/+/,'');
  const abs = path.resolve(HOME, rel);
  if(!abs.startsWith(HOME + path.sep) && abs!==HOME) return {error:'Forbidden: path traversal',status:403};
  // block hidden / internal dirs (except trash API handles its own)
  const parts = rel.split('/').filter(Boolean);
  if(parts.length && parts[0].startsWith('.') && !(parts[0]==='.trash')) return {error:'Forbidden: hidden path',status:403};
  return {abs, rel:'/'+rel};
}
function guard(p,res,next){
  const r=resolveInside(p);
  if(r.error) return res.status(r.status).json({error:r.error});
  return r;
}
app.use((req,res,next)=>{ // any raw system-path probe (e.g. GET /etc/shadow) -> 403
  for(const pre of SYSTEM_PREFIXES){ if(req.path===pre||req.path.startsWith(pre+'/')) return res.status(403).json({error:'Forbidden'}); }
  next();
});
app.use(express.json({limit:'2mb'}));
app.use(express.static(path.join(__dirname,'public')));

// ---------- State persistence (server-side JSON) ----------
function loadState(){ try{return JSON.parse(fs.readFileSync(STATE_FILE,'utf8'))}catch(e){return {}} }
function saveState(s){ fs.writeFileSync(STATE_FILE, JSON.stringify(s,null,2)); }
const TRASH_META_FILE = path.join(DATA_DIR, 'trash-meta.json');
function loadTrashMeta(){ try{return JSON.parse(fs.readFileSync(TRASH_META_FILE,'utf8'))}catch(e){return {}} }
function saveTrashMeta(m){ fs.writeFileSync(TRASH_META_FILE, JSON.stringify(m)); }
app.get('/api/state',(req,res)=>res.json(loadState()));
app.post('/api/state',(req,res)=>{ try{ saveState(req.body||{}); res.json({ok:true}); }catch(e){ res.status(500).json({error:String(e)}) } });

// ---------- Filesystem API ----------
app.get('/api/files',(req,res)=>{
  const r=guard(req.query.path||'/',res);
  if(res.headersSent) return;
  if(!fs.existsSync(r.abs)) return res.status(404).json({error:'not found'});
  const st=fs.statSync(r.abs);
  if(!st.isDirectory()) return res.status(400).json({error:'not a directory'});
  const items=fs.readdirSync(r.abs,{withFileTypes:true}).filter(d=>!d.name.startsWith('.')).map(d=>{
    const p=path.join(r.abs,d.name); let size=0,mtime=null;
    try{const s=fs.statSync(p);size=s.size;mtime=s.mtime.toISOString()}catch(e){}
    return {name:d.name, isDir:d.isDirectory(), size, mtime, ext:path.extname(d.name).toLowerCase()};
  }).sort((a,b)=>(b.isDir-a.isDir)||a.name.localeCompare(b.name));
  res.json({path:r.rel, items});
});
app.get('/api/file-text',(req,res)=>{
  const r=guard(req.query.path||'/',res); if(res.headersSent)return;
  if(!fs.existsSync(r.abs)) return res.status(404).json({error:'not found'});
  if(fs.statSync(r.abs).isDirectory()) return res.status(400).json({error:'is directory'});
  res.type('text/plain').send(fs.readFileSync(r.abs,'utf8'));
});
app.get('/api/raw',(req,res)=>{
  const r=guard(req.query.path||'/',res); if(res.headersSent)return;
  if(!fs.existsSync(r.abs)) return res.status(404).json({error:'not found'});
  if(fs.statSync(r.abs).isDirectory()) return res.status(400).json({error:'is directory'});
  res.sendFile(r.abs);
});
app.post('/api/mkdir',(req,res)=>{
  const r=guard(req.body.path||'/',res); if(res.headersSent)return;
  fs.mkdirSync(r.abs,{recursive:true}); res.json({ok:true,path:r.rel});
});
app.post('/api/write',(req,res)=>{
  const r=guard(req.body.path||'/',res); if(res.headersSent)return;
  fs.mkdirSync(path.dirname(r.abs),{recursive:true});
  fs.writeFileSync(r.abs, req.body.content||'');
  res.json({ok:true,path:r.rel});
});
app.post('/api/rename',(req,res)=>{
  const r=guard(req.body.path||'/',res); if(res.headersSent)return;
  const newName=String(req.body.newName||'').trim();
  if(!newName||newName.includes('/')||newName.includes('..')) return res.status(400).json({error:'bad name'});
  const dest=path.join(path.dirname(r.abs),newName);
  if(!dest.startsWith(HOME+path.sep)) return res.status(403).json({error:'Forbidden'});
  if(fs.existsSync(dest)) return res.status(409).json({error:'name exists'});
  fs.renameSync(r.abs,dest); res.json({ok:true,path:'/'+path.relative(HOME,dest)});
});
app.post('/api/trash',(req,res)=>{
  const r=guard(req.body.path||'/',res); if(res.headersSent)return;
  if(r.rel==='/') return res.status(400).json({error:'cannot trash root'});
  const base=path.basename(r.abs); let dest=path.join(TRASH_DIR,base), i=1;
  while(fs.existsSync(dest)){dest=path.join(TRASH_DIR, base.replace(/(\..*)?$/,'')+' '+i+ (path.extname(base)||'')); i++;}
  fs.renameSync(r.abs,dest);
  const meta=loadTrashMeta(); meta[path.basename(dest)]=r.rel; saveTrashMeta(meta);
  res.json({ok:true,trashed:path.basename(dest), original:r.rel});
});
app.get('/api/trash-list',(req,res)=>{
  const items=fs.readdirSync(TRASH_DIR,{withFileTypes:true}).map(d=>{
    const p=path.join(TRASH_DIR,d.name);let size=0,mtime=null;
    try{const s=fs.statSync(p);size=s.size;mtime=s.mtime.toISOString()}catch(e){}
    return {name:d.name,isDir:d.isDirectory(),size,mtime,ext:path.extname(d.name).toLowerCase()};
  }).sort((a,b)=>a.name.localeCompare(b.name));
  res.json({items});
});
app.post('/api/restore',(req,res)=>{
  const name=String(req.body.name||'');
  if(!name||name.includes('/')||name.includes('..')) return res.status(400).json({error:'bad name'});
  const src=path.join(TRASH_DIR,name);
  if(!src.startsWith(TRASH_DIR+path.sep)||!fs.existsSync(src)) return res.status(404).json({error:'not in trash'});
  const meta=loadTrashMeta(); const orig=meta[name]||('/'+name);
  const origAbs=path.resolve(HOME, orig.replace(/^\/+/,''));
  const destDir=(origAbs.startsWith(HOME+path.sep))?path.dirname(origAbs):HOME;
  fs.mkdirSync(destDir,{recursive:true});
  let dest=path.join(destDir,name), i=1;
  while(fs.existsSync(dest)){dest=path.join(destDir,name.replace(/(\..*)?$/,'')+' '+i+(path.extname(name)||''));i++;}
  fs.renameSync(src,dest); delete meta[name]; saveTrashMeta(meta);
  res.json({ok:true,path:'/'+path.relative(HOME,dest)});
});
app.post('/api/delete',(req,res)=>{
  const r=guard(req.body.path||'/',res); if(res.headersSent)return;
  if(!fs.existsSync(r.abs)) return res.status(404).json({error:'not found'});
  fs.rmSync(r.abs,{recursive:true,force:true}); res.json({ok:true});
});
app.post('/api/empty-trash',(req,res)=>{
  for(const n of fs.readdirSync(TRASH_DIR)) fs.rmSync(path.join(TRASH_DIR,n),{recursive:true,force:true});
  res.json({ok:true});
});

app.get('/api/health',(req,res)=>res.json({ok:true,home:HOME}));
app.listen(PORT,HOST,()=>console.log(`OpenOS listening on ${HOST}:${PORT} home=${HOME}`));
