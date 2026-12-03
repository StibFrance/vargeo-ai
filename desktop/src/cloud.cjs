"use strict";
const ORIGINS=["https://vargeo.ai","https://www.vargeo.ai"];
const isPortal=raw=>{try{const u=new URL(raw);return ORIGINS.includes(u.origin)&&!u.username&&!u.password;}catch{return false;}};
const ROUTES={status:{path:"/api/ai/status",method:"GET",timeout:15000},ask:{path:"/api/ai",method:"POST",timeout:240000},logout:{path:"/api/auth/logout",method:"POST",timeout:15000}};
function createCloudBridge({cookies,request=fetch}){
  let active=false;
  async function session(){
    for(const origin of ORIGINS){
      const values=await cookies.get({url:origin,name:"vargeo_session"});
      const c=values.find(c=>c.httpOnly&&c.secure&&c.path==="/"&&/^[A-Za-z0-9_-]{20,200}$/.test(c.value));
      if(c)return {origin,token:c.value};
    }return null;
  }
  async function send(kind,payload){
    const route=ROUTES[kind],s=await session();if(!s)throw Error("Connectez-vous au portail VarGéo.AI.");
    // Cookie is handled only in main, never in the local renderer. No redirect,
    // third-party endpoint, or configurable arbitrary URL.
    const response=await request(s.origin+route.path,{method:route.method,headers:{"accept":"application/json","cookie":"vargeo_session="+s.token,...(payload?{"content-type":"application/json"}:{})},...(payload?{body:JSON.stringify(payload)}:{}),redirect:"manual",signal:AbortSignal.timeout(route.timeout)});
    if(kind==="logout")return null;
    if(response.status===401||response.status===403||response.status>=300&&response.status<400)throw Error("Session expirée ou accès IA non autorisé. Reconnectez-vous.");
    if(!String(response.headers.get("content-type")||"").includes("application/json"))throw Error("Réponse inattendue du portail.");
    const data=await response.json();
    if(!response.ok)throw Error(typeof data.error==="string"?data.error.slice(0,300):"Passerelle indisponible.");
    return data;
  }
  return {
    async status(){if(!await session())return {connected:false,configured:false,model:null};const s=await send("status");return {connected:true,configured:s.configured===true,model:typeof s.model==="string"?s.model:null,provider:typeof s.provider==="string"?s.provider:"gateway",limit:Math.min(6000,Number(s.limits?.maxQuestionChars)||6000)};},
    async ask(text){
      if(active)throw Error("Une analyse IA est déjà en cours.");
      if(typeof text!=="string"||!text.trim()||text.length>6000)throw Error("Message obligatoire, 6000 caractères maximum.");
      active=true;try{const data=await send("ask",{projectId:null,question:text.trim()});if(typeof data.answer!=="string"||!data.answer.trim())throw Error("Réponse IA vide.");return {answer:data.answer.slice(0,200000),status:String(data.status||""),runId:String(data.runId||""),sources:Array.isArray(data.sources)?data.sources.slice(0,30).map(s=>({id:String(s.id||""),title:String(s.title||""),reference:String(s.reference||""),page:s.page??null})):[]};}finally{active=false;}
    },
    async logout(){try{if(await session())await send("logout");}finally{for(const origin of ORIGINS)await cookies.remove(origin,"vargeo_session");}},
  };
}
module.exports={ORIGINS,isPortal,createCloudBridge};
