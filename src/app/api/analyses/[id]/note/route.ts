import { getCurrentUser,projectScope } from "@/lib/auth";
import { db } from "@/lib/db";
import { renderGeoNote } from "@/lib/geo-note";
export async function GET(_req:Request,{params}:{params:Promise<{id:string}>}){
  const user=await getCurrentUser();if(!user)return Response.json({error:"Authentification requise"},{status:401});
  if(user.role==="client")return Response.json({error:"Droit insuffisant"},{status:403});
  const {id}=await params;if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id))return Response.json({error:"Identifiant invalide"},{status:400});
  const scope=projectScope(user,"p",2),rows=await db().query("SELECT a.id,a.outputs,a.created_at,p.code,p.title FROM analyses a JOIN projects p ON p.id=a.project_id WHERE a.id=$1 AND a.module_code='M50' AND "+scope.clause,[id,...scope.params]);
  if(!rows[0])return Response.json({error:"Note introuvable"},{status:404});
  const r=rows[0];
  return new Response(renderGeoNote(r,r.outputs,String(r.id),new Date(r.created_at).toISOString()),{headers:{"content-type":"text/html; charset=utf-8","cache-control":"private, no-store","content-security-policy":"default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; frame-ancestors 'none'","x-content-type-options":"nosniff"}});
}
