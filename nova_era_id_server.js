// Servidor de IDs do Nova Era — sem dependências. Rode: node nova_era_id_server.js
// POST /register {name, token} -> {id, name}   (idempotente pelo token do aparelho)
// GET  /player/:id             -> {id, name}   (para amigos, convites e salas)
// Os dados ficam em players.json (faça backup). Em produção, coloque atrás de HTTPS.
const http=require('http'),fs=require('fs'),path=require('path');
const FILE=path.join(__dirname,'players.json'),PORT=process.env.PORT||8787;
let db={next:1,players:{},byToken:{}};
try{db=JSON.parse(fs.readFileSync(FILE,'utf8'))}catch(e){}
const save=()=>{fs.writeFileSync(FILE+'.tmp',JSON.stringify(db));fs.renameSync(FILE+'.tmp',FILE)};
const ok=/^[\p{L}\p{N}_.\- ]{3,16}$/u;
const send=(res,c,o)=>{res.writeHead(c,{'Content-Type':'application/json','Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'Content-Type','Access-Control-Allow-Methods':'GET,POST,OPTIONS'});res.end(JSON.stringify(o))};
http.createServer((req,res)=>{
 if(req.method==='OPTIONS')return send(res,204,{});
 if(req.method==='GET'){const m=req.url.match(/^\/player\/(\d+)$/);const p=m&&db.players[m[1]];return p?send(res,200,{id:p.id,name:p.name}):send(res,404,{error:'not_found'})}
 if(req.method==='POST'&&req.url==='/register'){let b='';req.on('data',d=>{b+=d;if(b.length>2048)req.destroy()});req.on('end',()=>{
  let j;try{j=JSON.parse(b)}catch(e){return send(res,400,{error:'bad_json'})}
  const name=String(j.name||'').replace(/\s+/g,' ').trim(),token=String(j.token||'');
  if(!ok.test(name)||token.length<16||token.length>64)return send(res,400,{error:'invalid'});
  let id=db.byToken[token];
  if(id==null){id=db.next++;db.byToken[token]=id;db.players[id]={id,name,created:Date.now()};save()}
  send(res,200,{id,name:db.players[id].name})});return}
 send(res,404,{error:'not_found'})}).listen(PORT,()=>console.log('Nova Era ID server na porta',PORT));
