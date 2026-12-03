"use strict";
const {app,BrowserWindow,Menu,dialog,session,ipcMain,protocol,shell}=require("electron");
const fs=require("node:fs/promises"),path=require("node:path"),{Worker}=require("node:worker_threads");
const {openStore,VERSION,MODULES}=require("./local-store.cjs");
const {createCloudBridge,isPortal}=require("./cloud.cjs");
const APP_URL="vargeo://desktop/index.html",SMOKE=process.argv.includes("--desktop-smoke")&&process.env.VARGEO_DESKTOP_SMOKE_DIR;
if(SMOKE)app.setPath("userData",path.resolve(SMOKE,"profile"));
app.enableSandbox();
protocol.registerSchemesAsPrivileged([{scheme:"vargeo",privileges:{standard:true,secure:true,supportFetchAPI:true}}]);
const assets={"/index.html":["index.html","text/html; charset=utf-8"],"/styles.css":["styles.css","text/css; charset=utf-8"],"/renderer.js":["generated/renderer.js","text/javascript; charset=utf-8"]};
let win,portal,store,cloud,calcBusy=false,aiBusy=false;
const safePrefs={nodeIntegration:false,contextIsolation:true,sandbox:true,webSecurity:true,allowRunningInsecureContent:false};
function isLocal(raw){return raw===APP_URL;}
function guard(sender){if(!win||win.isDestroyed()||sender.sender!==win.webContents||!sender.senderFrame||sender.senderFrame!==win.webContents.mainFrame||!isLocal(sender.senderFrame.url))throw Error("Origine IPC non autorisée.");}
function handle(name,fn){ipcMain.handle("desktop:"+name,async(e,...args)=>{guard(e);return await fn(...args);});}
function secureWindow(w,allowed){
  w.webContents.setWindowOpenHandler(()=>({action:"deny"}));
  for(const name of ["will-navigate","will-redirect","will-frame-navigate"])w.webContents.on(name,(event,url)=>{const target=typeof url==="string"?url:url?.url;if(!allowed(target))event.preventDefault();});
  w.webContents.on("will-attach-webview",e=>e.preventDefault());
}
function workerFile(){return app.isPackaged?path.join(process.resourcesPath,"app.asar.unpacked","src","generated","worker.cjs"):path.join(__dirname,"generated","worker.cjs");}
function runEngine(slug,inputs){return new Promise((resolve,reject)=>{
  const w=new Worker(workerFile(),{workerData:{slug,inputs},resourceLimits:{maxOldGenerationSizeMb:384}});let settled=false;
  const finish=(err,data)=>{if(settled)return;settled=true;clearTimeout(timer);void w.terminate();err?reject(err):resolve(data);};
  const timer=setTimeout(()=>finish(Error("Temps de calcul dépassé (120 s). Réduire le maillage ou les phases.")),120000);
  w.once("message",m=>m?.ok?finish(null,m.outputs):finish(Error(String(m?.error||"Calcul impossible"))));
  w.once("error",e=>finish(Error("Moteur de calcul interrompu : "+e.message)));
  w.once("exit",()=>finish(Error("Moteur de calcul arrêté sans résultat.")));
});}
async function calculate(slug,inputs,projectId){
  if(calcBusy)throw Error("Un calcul est déjà en cours.");
  calcBusy=true;try{const p=store.prepare(slug,inputs,projectId),outputs=await runEngine(slug,p.calculationInputs);return store.save(projectId,p.mod,p.inputs,outputs);}finally{calcBusy=false;}
}
async function openPortal(){
  if(portal&&!portal.isDestroyed()){portal.focus();return true;}
  portal=new BrowserWindow({width:1250,height:850,title:"VarGéo.AI — espace connecté",webPreferences:{...safePrefs,partition:"persist:vargeo-portal"}});
  secureWindow(portal,isPortal);portal.on("closed",()=>{portal=null;});
  try{await portal.loadURL("https://vargeo.ai");}catch{dialog.showErrorBox("Connexion indisponible","Vérifiez votre accès Internet. Les calculs locaux restent utilisables.");}
  return true;
}
async function saveRecord(id,kind){
  const a=store.getAnalysis(id),ext=kind==="note"?"html":"json";
  const d=await dialog.showSaveDialog(win,{defaultPath:a.module_code+"-"+a.id.slice(0,8)+"."+ext,filters:[{name:kind==="note"?"Note imprimable HTML":"Résultat JSON",extensions:[ext]}]});
  if(d.canceled||!d.filePath)return false;
  await fs.writeFile(d.filePath,kind==="note"?store.noteHtml(id):JSON.stringify(a,null,2),"utf8");return true;
}
async function pdfNote(id){
  const html=store.noteHtml(id),d=await dialog.showSaveDialog(win,{defaultPath:"VarGeo-note-"+id.slice(0,8)+".pdf",filters:[{name:"PDF",extensions:["pdf"]}]});
  if(d.canceled||!d.filePath)return false;
  if(Buffer.byteLength(html)>1500000)throw Error("Note trop longue pour l'impression directe : exporter en HTML.");
  const p=new BrowserWindow({show:false,webPreferences:{...safePrefs,partition:"vargeo-print"}});
  const printUrl="data:text/html;charset=utf-8,"+encodeURIComponent(html);
  secureWindow(p,url=>url===printUrl);
  try{await p.loadURL(printUrl);const pdf=await p.webContents.printToPDF({pageSize:"A4",printBackground:true,margins:{top:.45,bottom:.45,left:.45,right:.45}});await fs.writeFile(d.filePath,pdf);return true;}finally{if(!p.isDestroyed())p.destroy();}
}
function register(){
  handle("catalog",()=>({version:VERSION,modules:MODULES}));
  handle("projects",()=>store.projects());
  handle("create-project",(code,title)=>store.createProject(code,title));
  handle("history",id=>store.listAnalyses(id));
  handle("analysis",id=>store.getAnalysis(id));
  handle("calculate",calculate);
  handle("export-json",id=>saveRecord(id,"json"));
  handle("export-note",id=>saveRecord(id,"note"));
  handle("export-pdf",pdfNote);
  handle("backup",async()=>{const d=await dialog.showSaveDialog(win,{defaultPath:"VarGeo-sauvegarde-"+new Date().toISOString().slice(0,10)+".sqlite",filters:[{name:"SQLite",extensions:["sqlite"]}]});if(d.canceled||!d.filePath)return false;try{await fs.stat(d.filePath);throw Error("Choisir un nouveau fichier de sauvegarde (sans écraser un fichier existant).");}catch(e){if(e.code!=="ENOENT")throw e;}store.backup(d.filePath);return true;});
  handle("portal",openPortal);
  handle("cloud-status",()=>cloud.status());
  handle("cloud-logout",async()=>{if(aiBusy)throw Error("Analyse IA en cours.");await cloud.logout();if(portal&&!portal.isDestroyed())portal.close();return true;});
  handle("cloud-ask",async text=>{
    if(aiBusy)throw Error("Une analyse IA est déjà en cours.");
    if(typeof text!=="string"||!text.trim()||text.length>6000)throw Error("Message : 1 à 6000 caractères.");
    aiBusy=true;try{
      const answer=await dialog.showMessageBox(win,{type:"question",title:"Transmission à la passerelle IA",message:"Envoyer ce texte au serveur VarGéo.AI et à son fournisseur IA ?",detail:text,buttons:["Annuler","Envoyer"],defaultId:0,cancelId:0,noLink:true});
      if(answer.response!==1)return {cancelled:true};
      return await cloud.ask(text);
    }finally{aiBusy=false;}
  });
}
async function smoke(){
  // Runs the real installed application, isolated data, local UI and worker.
  const out=path.resolve(SMOKE,"smoke.json");
  try{
    await win.webContents.executeJavaScript("document.fonts.ready.then(()=>true)");
    const api=await win.webContents.executeJavaScript("window.vargeoDesktop.catalog()");
    if(api.modules.length!==53)throw Error("Catalogue incorrect.");
    const proj=await win.webContents.executeJavaScript("window.vargeoDesktop.createProject('SMOKE','Recette Windows')");
    const m=api.modules.find(m=>m.code==="M35"),inputs=Object.fromEntries(m.fields.map(f=>[f.name,f.defaultValue]));
    const saved=await win.webContents.executeJavaScript("window.vargeoDesktop.calculate("+JSON.stringify(m.slug)+","+JSON.stringify(inputs)+","+JSON.stringify(proj.id)+")");
    if(saved.module_code!=="M35"||!Number.isFinite(saved.outputs.total_settlement_mm))throw Error("Calcul local non restitué.");
    const note=await win.webContents.executeJavaScript("window.vargeoDesktop.calculate('geo-report',"+JSON.stringify({title:"Note recette",selection:saved.id})+","+JSON.stringify(proj.id)+")");
    if(note.outputs.analysis_count!==1||!store.noteHtml(note.id).includes("non certifiée"))throw Error("Note locale invalide.");
    const hist=await win.webContents.executeJavaScript("window.vargeoDesktop.history("+JSON.stringify(proj.id)+")");
    if(hist.length!==2)throw Error("Historique local invalide.");
    const title=await win.webContents.executeJavaScript("document.title");
    if(!title.includes("VarGéo.AI"))throw Error("Interface locale absente.");
    await fs.writeFile(out,JSON.stringify({ok:true,modules:53,worker:true,sqlite:true,renderer:true,note:true,version:app.getVersion()}));app.exit(0);
  }catch(e){await fs.writeFile(out,JSON.stringify({ok:false,error:String(e.stack||e)}));app.exit(1);}
}
if(!app.requestSingleInstanceLock()){app.quit();}else{
 app.on("second-instance",()=>{if(win&&!win.isDestroyed()){if(win.isMinimized())win.restore();win.focus();}});
 app.whenReady().then(async()=>{
  const local=session.fromPartition("vargeo-local"),remote=session.fromPartition("persist:vargeo-portal");
  for(const s of [local,remote,session.fromPartition("vargeo-print")]){s.setPermissionRequestHandler((_w,_p,cb)=>cb(false));s.setPermissionCheckHandler(()=>false);}
  local.webRequest.onBeforeRequest({urls:["http://*/*","https://*/*"]},(_d,cb)=>cb({cancel:true}));
  session.fromPartition("vargeo-print").webRequest.onBeforeRequest({urls:["http://*/*","https://*/*"]},(_d,cb)=>cb({cancel:true}));
  local.protocol.handle("vargeo",async request=>{
    const u=new URL(request.url),asset=u.hostname==="desktop"&&request.method==="GET"&&Object.hasOwn(assets,u.pathname)&&assets[u.pathname];if(!asset)return new Response("Introuvable",{status:404});
    const body=await fs.readFile(path.join(__dirname,asset[0]));
    return new Response(body,{headers:{"content-type":asset[1],"content-security-policy":"default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'none'; base-uri 'none'; frame-src 'none'; object-src 'none'","x-content-type-options":"nosniff"}});
  });
  await fs.mkdir(app.getPath("userData"),{recursive:true});store=openStore(path.join(app.getPath("userData"),"vargeo-local-v3.sqlite"));cloud=createCloudBridge({cookies:remote.cookies});
  win=new BrowserWindow({width:1480,height:940,minWidth:1000,minHeight:680,show:!SMOKE,title:"VarGéo.AI Desktop",backgroundColor:"#edf2f7",webPreferences:{...safePrefs,preload:path.join(__dirname,"preload.cjs"),partition:"vargeo-local"}});
  secureWindow(win,isLocal);register();
  Menu.setApplicationMenu(Menu.buildFromTemplate([{label:"VarGéo.AI",submenu:[{label:"Espace connecté",click:()=>void openPortal()},{label:"Dossier des données locales",click:()=>void shell.openPath(app.getPath("userData"))},{type:"separator"},{role:"quit"}]},{label:"Affichage",submenu:[{role:"zoomIn"},{role:"zoomOut"},{role:"resetZoom"},{role:"togglefullscreen"}]}]));
  await win.loadURL(APP_URL);
  if(SMOKE)await smoke();
 }).catch(async e=>{if(SMOKE)await fs.writeFile(path.resolve(SMOKE,"smoke.json"),JSON.stringify({ok:false,error:String(e.stack||e)})).catch(()=>{});else dialog.showErrorBox("Démarrage VarGéo.AI",String(e.message||e));app.exit(1);});
 app.on("window-all-closed",()=>app.quit());
 app.on("before-quit",()=>{try{store?.close();}catch{}});
}
