const {contextBridge,ipcRenderer}=require("electron");
const call=(name,...args)=>ipcRenderer.invoke("desktop:"+name,...args);
contextBridge.exposeInMainWorld("vargeoDesktop",Object.freeze({
 catalog:()=>call("catalog"),projects:()=>call("projects"),createProject:(code,title)=>call("create-project",code,title),history:id=>call("history",id),analysis:id=>call("analysis",id),calculate:(slug,inputs,id)=>call("calculate",slug,inputs,id),exportJson:id=>call("export-json",id),exportNote:id=>call("export-note",id),exportPdf:id=>call("export-pdf",id),backup:()=>call("backup"),openPortal:()=>call("portal"),cloudStatus:()=>call("cloud-status"),cloudAsk:text=>call("cloud-ask",text),cloudLogout:()=>call("cloud-logout")
}));
