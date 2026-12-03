import { NextResponse } from "next/server";
import { getCurrentUser,projectScope } from "@/lib/auth";
import { calculateModule } from "@/lib/calculations";
import { getModuleBySlug } from "@/lib/modules";
import { db,withDbTransaction } from "@/lib/db";
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export async function POST(req:Request,{params}:{params:Promise<{slug:string}>}){
  try{
    const user=await getCurrentUser();if(!user)return NextResponse.json({error:"Authentification requise"},{status:401});
    if(user.role==="client")return NextResponse.json({error:"Droit insuffisant"},{status:403});
    const {slug}=await params,mod=getModuleBySlug(slug);if(!mod)return NextResponse.json({error:"Module inconnu"},{status:404});
    const body=await req.json();
    if(!body||typeof body!=="object"||!body.inputs||typeof body.inputs!=="object"||Array.isArray(body.inputs))return NextResponse.json({error:"Entrées invalides"},{status:400});
    const inputs:Record<string,unknown>=Object.fromEntries(mod.fields.map(f=>[f.name,body.inputs[f.name]]));
    const projectId=body.projectId||null;
    if(projectId!==null&&(typeof projectId!=="string"||!uuid.test(projectId)))return NextResponse.json({error:"Identifiant d'affaire invalide"},{status:400});
    if(slug==="geo-report"&&!projectId)return NextResponse.json({error:"Une affaire est obligatoire pour GEO REPORT."},{status:400});
    const sql=db(),scope=projectScope(user,"p",2);
    if(projectId){const project=await sql.query("SELECT p.id FROM projects p WHERE p.id=$1 AND "+scope.clause,[projectId,...scope.params]);if(!project[0])return NextResponse.json({error:"Affaire non autorisée"},{status:403});}
    let calculationInput=inputs;
    if(slug==="geo-report"){
      const selection=String(inputs.selection??"").trim(),all=selection.toUpperCase()==="ALL",ids=all?[]:selection.split(";").map(s=>s.trim());
      if(!all&&(ids.length<1||ids.length>20||ids.some(s=>!uuid.test(s))||new Set(ids.map(s=>s.toLowerCase())).size!==ids.length))return NextResponse.json({error:"Sélection : ALL ou 1 à 20 UUID distincts."},{status:400});
      const rows=await sql.query("SELECT id,module_code,title,calculation_version,status,created_at,standard_refs,inputs,outputs FROM analyses WHERE project_id=$1 AND module_code<>'M50' AND status IN ('draft','validated')"+(all?"":" AND id=ANY($2::uuid[])")+" ORDER BY created_at DESC,id LIMIT 20",all?[projectId]:[projectId,ids]);
      if(!all&&rows.length!==ids.length)return NextResponse.json({error:"Un calcul sélectionné n'est pas disponible dans cette affaire."},{status:403});
      calculationInput={...inputs,analyses:rows.map(a=>({...a,created_at:new Date(a.created_at).toISOString()}))};
    }
    const outputs=calculateModule(slug,calculationInput);
    const code=Number(mod.code.slice(1)),calculationVersion=code>=51?"3.0.0-pre":code>=41||code<=9||code===39?"2.5.1-pre":code>=35?"2.4.0-pre":code>=30?"2.3.0-pre":code>=24?"2.2.0-pre":code>=21?"2.1.0-pre":code>=10?"2.0.0-pre":"1.0.0";
    let analysisId:string|null=null;
    if(projectId){
      analysisId=await withDbTransaction(async tx=>{
        // Recheck the project in the same transaction; lock the project against deletion.
        const project=await tx.query("SELECT p.id FROM projects p WHERE p.id=$1 AND "+scope.clause+" FOR SHARE",[projectId,...scope.params]);
        if(!project[0])throw new Error("Affaire non autorisée");
        const rows=await tx.query("INSERT INTO analyses(project_id,module_code,title,inputs,outputs,standard_refs,created_by,calculation_version) VALUES($1,$2,$3,$4::jsonb,$5::jsonb,$6,$7,$8) RETURNING id",[projectId,mod.code,mod.code+" "+mod.title,JSON.stringify(inputs),JSON.stringify(outputs),mod.standards,user.id,calculationVersion]);
        const id=String(rows[0].id);
        await tx.query("INSERT INTO audit_log(organization_id,user_id,action,entity_type,entity_id,details) VALUES($1,$2,'calculate','analysis',$3,$4::jsonb)",[user.organization_id,user.id,id,JSON.stringify({module:mod.code,calculationVersion})]);
        return id;
      });
    }
    return NextResponse.json({analysisId,module:mod.code,calculationVersion,standards:mod.standards,outputs});
  }catch(e){const message=e instanceof Error?e.message:"Calcul impossible";return NextResponse.json({error:message},{status:400});}
}
