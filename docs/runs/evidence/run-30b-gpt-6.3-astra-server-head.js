const express=require('express'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto')
const landscape=require('./public/art'),app=express(),base=path.join(__dirname,'data'),home=path.join(base,'Home'),trashDir=path.join(base,'Trash')
const folders=['Desktop','Documents','Downloads','Pictures','Music']
for(const folder of [home,trashDir,...folders.map(f=>path.join(home,f))])fs.mkdirSync(folder,{recursive:true})
const wallpapers=['Alpine Sunset','Morning Mist','Twilight'].map((name,i)=>{
 const svg=landscape(i),file=path.join(home,'Pictures',name+'.svg')
 if(!fs.existsSync(path.join(base,'initialized')))fs.writeFileSync(file,svg)
 return svg
})
if(!fs.existsSync(path.join(base,'initialized'))){
 fs.mkdirSync(path.join(home,'Desktop','Projects'),{recursive:true})
 fs.writeFileSync(path.join(home,'Desktop','Welcome.txt'),'Welcome to OpenOS\n\nYour desktop is yours to explore.\n\nOpen Finder to browse your home folder, or press ⌘ Space (Ctrl Space on Linux or Windows) to search for apps.\n\nTry right-clicking a file to rename it or move it to the Trash. Open Settings to choose another landscape.\n')
 fs.writeFileSync(path.join(home,'Documents','Ideas.txt'),'Weekend ideas\n\n• Hike to the lake\n• Print photos\n• Make a playlist\n')
 fs.writeFileSync(path.join(base,'initialized'),'1')
}
function read(name,fallback){let file=path.join(base,name+'.json');return fs.existsSync(file)?JSON.parse(fs.readFileSync(file,'utf8')):fallback}
function store(name,data){const file=path.join(base,name+'.json');fs.writeFileSync(file+'.next',JSON.stringify(data));fs.renameSync(file+'.next',file)}
let trash=read('trash',[])
const fail=(error,status=400)=>{throw Object.assign(Error(error),{status})}
function safe(v){
 if(typeof v!=='string'||!v.startsWith('/')||/[\\\0]/.test(v))fail('Access denied',403)
 const parts=v.split('/').filter(Boolean)
 if((parts.length&&!folders.includes(parts[0]))||parts.some(p=>p==='..'||p==='.'))fail('Access denied',403)
 let file=home
 for(let p of parts){file=path.join(file,p);if(fs.lstatSync(file,{throwIfNoEntry:false})?.isSymbolicLink())fail('Access denied',403)}
 return file
}
function nameOf(n){if(typeof n!=='string'||!n.trim()||n.length>180||/[\/\\\x00-\x1f]/.test(n)||['.','..'].includes(n))fail('Choose a valid name');return n}
function free(file){if(fs.existsSync(file))fail('That name is already taken',409);return file}
function describe(file){const s=fs.lstatSync(file);return {name:path.basename(file),type:s.isDirectory()?'folder':'file',size:s.size,date:s.mtimeMs}}
app.disable('x-powered-by');app.use(express.json({limit:'2mb'}))
app.use((req,res,next)=>{res.set('X-Content-Type-Options','nosniff');if(req.path.startsWith('/api'))res.set('Cache-Control','no-store');next()})
app.get('/wall/:id.svg',(req,res)=>{const svg=wallpapers[+req.params.id];if(!svg)return res.sendStatus(404);res.type('svg').send(svg)})
app.get('/api/state',(req,res)=>res.json(read('session',{})))
app.post('/api/state',(req,res)=>{store('session',req.body);res.json({ok:true})})
app.get(['/api/fs','/api/fs/list','/api/files','/api/list'],(req,res)=>{
 const file=safe(req.query.path??'/');if(!fs.statSync(file).isDirectory())fail('Not a directory')
 res.json(fs.readdirSync(file,{withFileTypes:true}).filter(d=>!d.isSymbolicLink()&&(file!==home||folders.includes(d.name))).map(d=>describe(path.join(file,d.name))))
})
app.get(['/api/fs/read','/api/read','/api/file'],(req,res)=>{
 const file=safe(req.query.path),s=fs.statSync(file);if(!s.isFile())fail('Not a file');if(s.size>12000000)fail('File too large')
 res.set('Content-Security-Policy',"sandbox; default-src 'none'; style-src 'unsafe-inline'")
 if(req.query.raw){let ext=path.extname(file).toLowerCase();res.type(['.svg','.jpg','.jpeg','.png','.webp','.gif','.wav','.mp3'].includes(ext)?ext:'text/plain').send(fs.readFileSync(file))}
 else res.json({text:fs.readFileSync(file,'utf8')})
})
app.get('/api/trash',(req,res)=>res.json(trash))
app.post('/api/fs/:operation',(req,res)=>{
 const op=req.params.operation,{path:v,name,text,id}=req.body
 if(['restore','delete','empty'].includes(op)){
 const items=trash.filter(t=>op==='empty'||t.id===id);if(!items.length&&op!=='empty')fail('Item not in Trash')
 for(let t of items){const file=path.join(trashDir,t.id);if(op==='restore'){let dest=safe(t.path);if(!fs.existsSync(path.dirname(dest)))dest=safe('/Desktop/'+t.name);fs.renameSync(file,free(dest))}else fs.rmSync(file,{recursive:true,force:true})}
 trash=trash.filter(t=>!items.includes(t));store('trash',trash);return res.json({ok:true})
 }
 const file=safe(v);if(file===home||path.dirname(file)===home)fail('Protected folder',403)
 if(op==='mkdir')fs.mkdirSync(free(file))
 else if(op==='write'){if(typeof text!=='string'||text.length>1000000)fail('Invalid text');fs.writeFileSync(file,text,{flag:req.body.create?'wx':'w'})}
 else if(op==='rename'){let to=path.join(path.dirname(file),nameOf(name));if(to!==file)fs.renameSync(file,free(to))}
 else if(op==='trash'){let t={...describe(file),path:v,id:crypto.randomUUID()};fs.renameSync(file,path.join(trashDir,t.id));trash.push(t);store('trash',trash)}
 else fail('Unknown operation')
 res.json({ok:true})
})
app.use('/etc',(req,res)=>res.sendStatus(403))
app.use('/api',(req,res)=>res.status(403).json({error:'Access denied'}))
app.use(express.static(path.join(__dirname,'public')))
app.use((err,req,res,next)=>res.status(err.status||400).json({error:err.code?({ENOENT:'File not found',EEXIST:'Name already exists',EISDIR:'This is a folder'}[err.code]||'File operation failed'):err.message}))
const port=Number(process.env.PORT||process.argv[2]||3000)
app.listen(port,()=>console.log('OpenOS listening on '+port))
