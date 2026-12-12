const express=require('express'),fs=require('fs'),path=require('path')
const app=express(),root=path.join(__dirname,'Home'),stateFile=path.join(__dirname,'state.json'),trashFile=path.join(__dirname,'trash.json')
const folders=['Desktop','Documents','Downloads','Music','Pictures','Movies','.Trash']
if(!fs.existsSync(root)){
 fs.mkdirSync(root);for(let f of folders)fs.mkdirSync(path.join(root,f))
 for(let f of ['Desktop/Projects','Documents/Work','Documents/Personal'])fs.mkdirSync(path.join(root,f))
 for(let [f,s] of [['Welcome.txt','Welcome to OpenOS!\n\nPress ⌘ Space to find an app. Right-click a file to rename it or move it to Trash.'],['Documents/Ideas.txt','Weekend ideas\n• Explore the lake trail\n• Photograph the sunset'],['Downloads/Readme.txt','Your downloads live here.']])fs.writeFileSync(path.join(root,f),s)
 for(let [i,name] of ['Dusk','Pacific','Aurora','Mesa','Alpine','Horizon'].entries()){
 let [a,b,c]=[['5555b5','ffac97','303872'],['00a4d1','ffeeac','055477'],['103665','69edb3','135060'],['e56448','ffc877','8a2b3e'],['327abd','ffddce','38417e'],['d55693','ffca70','722852']][i]
 let svg=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 600" width="900" height="600"><defs><linearGradient id="a" x2="0" y2="1"><stop stop-color="#${a}"/><stop offset="1" stop-color="#${b}"/></linearGradient></defs><path fill="url(#a)" d="M0 0H900V600H0Z"/><circle cx="${220+i*89}" cy="${210+i*15}" r="92" fill="#fff6d3"/>${[0,1,2,3,4].map(j=>`<path fill="#${c}" opacity="${.24+j*.17}" d="M0 600 ${Array.from({length:181},(_,k)=>`L${5*k} ${320+j*51+62*Math.sin(k/30+i+j*2)+22*Math.cos(k/9+j*i)+Math.random()*9}`).join(' ')} V600Z"/>`).join('')}</svg>`
 fs.writeFileSync(path.join(root,'Pictures',name+'.svg'),svg);if(!i)fs.writeFileSync(path.join(root,'Lake.svg'),svg)
 }
}
const readJSON=f=>fs.existsSync(f)?JSON.parse(fs.readFileSync(f,'utf8')):{},writeJSON=(f,v)=>{fs.writeFileSync(f+'.new',JSON.stringify(v));fs.renameSync(f+'.new',f)}
let trash=readJSON(trashFile)
function fail(status,error){throw Object.assign(Error(error),{status})}
function valid(s){if(typeof s!=='string'||!s||s.startsWith('.')||/[\x00-\x1f/\\]/.test(s)||s.length>180)fail(403,'Path not allowed');return s}
function resolve(p){if(typeof p!=='string'||!p.startsWith('/'))fail(403,'Path not allowed');let parts=p.slice(1).split('/').filter(Boolean),f=root
 if(parts[0]&&/^(etc|proc|root|sys|dev|var|usr|tmp|home|bin|opt|boot|run|mnt|lib|srv|sbin)$/i.test(parts[0]))fail(403,'Path not allowed')
 for(let [i,s] of parts.entries()){if(i||s!=='.Trash')valid(s);f=path.join(f,s);if(fs.lstatSync(f,{throwIfNoEntry:false})?.isSymbolicLink())fail(403,'Path not allowed')}return f}
function unused(p){let f=resolve(p);if(fs.existsSync(f))fail(409,'Name already in use');return f}
function mutable(f){if(f===root||folders.includes(path.relative(root,f)))fail(403,'Protected folder')}
app.use(express.json({limit:'5mb'}))
app.use((req,res,next)=>{if(req.query.path)resolve(req.query.path);next()})
app.get('/api/state',(req,res)=>res.json(readJSON(stateFile)))
app.post('/api/state',(req,res)=>{writeJSON(stateFile,req.body);res.json({ok:true})})
app.get(['/api/fs','/api/fs/list','/api/list','/api/files'],(req,res)=>{
 let p=req.query.path||'/',f=resolve(p);let entries=[];for(let name of fs.readdirSync(f)){if(name.startsWith('.'))continue;let file=path.join(f,name),stat=fs.lstatSync(file);if(!stat.isDirectory()&&!stat.isFile())continue;entries.push({name,path:path.posix.join(p,name),dir:stat.isDirectory(),size:stat.size,modified:stat.mtime})}res.json(entries.sort((a,b)=>b.dir-a.dir||a.name.localeCompare(b.name)))})
app.get(['/api/fs/read','/api/read'],(req,res)=>{let f=resolve(req.query.path);if(!fs.statSync(f).isFile())fail(400,'Choose a file');res.set({'Content-Security-Policy':"default-src 'none'; sandbox",'X-Content-Type-Options':'nosniff','Cache-Control':'no-store'});if(!/\.(png|jpe?g|gif|webp|svg)$/i.test(f))res.type('text/plain');res.sendFile(f,{dotfiles:'allow'})})
app.post('/api/fs/:action',(req,res)=>{let {path:p,name,text}=req.body,f=resolve(p),dest;let bin=path.join(root,'.Trash');mutable(f)
 switch(req.params.action){
 case 'mkdir':fs.mkdirSync(unused(p));break
 case 'write':if(typeof text!=='string'||!f.endsWith('.txt'))fail(400,'Save as .txt');fs.writeFileSync(f,text);break
 case 'rename':dest=path.posix.join(path.posix.dirname(p),valid(name));fs.renameSync(f,unused(dest));break
 case 'trash':{let base=path.basename(f),n=base,i=1;while(fs.existsSync(path.join(bin,n)))n=i+++' '+base;fs.renameSync(f,path.join(bin,n));trash[n]=p;writeJSON(trashFile,trash);break}
 case 'restore':case 'delete':if(path.dirname(f)!==bin)fail(403,'Only available in Trash');if(req.params.action==='restore'){dest=trash[path.basename(f)]||'/Desktop/'+path.basename(f);fs.renameSync(f,unused(dest))}else fs.rmSync(f,{recursive:true});delete trash[path.basename(f)];writeJSON(trashFile,trash);break
 default:fail(404,'Unknown operation')}
 res.json({ok:true,path:dest})})
for(let file of ['index.html','style.css','apps.css','art.js','shell.js','files.js','apps.js'])app.get('/'+(file==='index.html'?'':file),(req,res)=>res.sendFile(path.join(__dirname,file)))
app.use((req,res)=>res.status(403).json({error:'Path not allowed'}))
app.use((err,req,res,next)=>res.status(err.status||400).json({error:err.status?err.message:err.code==='ENOENT'?'File or folder not found':'Cannot complete operation'}))
app.listen(process.env.PORT||3000,()=>console.log('OpenOS ready'))
