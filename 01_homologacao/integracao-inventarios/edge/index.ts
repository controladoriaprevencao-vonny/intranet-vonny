import {importFinalRows,identification,ready,hasRecountAudit} from "./parser.js";
const url=Deno.env.get("SUPABASE_URL")!;
const key=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const json=(body:unknown,status=200)=>new Response(JSON.stringify(body),{status,headers:{"Content-Type":"application/json","Cache-Control":"no-store"}});
async function rpc(name:string,args:unknown){const res=await fetch(url+"/rest/v1/rpc/"+name,{method:"POST",headers:{apikey:key,Authorization:"Bearer "+key,"Content-Type":"application/json"},body:JSON.stringify(args)});if(!res.ok)throw Error("Banco não confirmou a operação. Verifique se já existe um inventário em tratamento.");return await res.json();}
Deno.serve(async req=>{
 if(req.method!=="POST")return json({error:"Método inválido"},405);
 const token=req.headers.get("X-Inventario-Token")||"",sheet=req.headers.get("X-Planilha-Id")||"";
 if(!/^[a-f0-9]{64}$/.test(token)||!/^[a-zA-Z0-9_-]{20,100}$/.test(sheet))return json({error:"Credencial inválida"},401);
 const digest=Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(token))),b=>b.toString(16).padStart(2,"0")).join("");
 const q=new URLSearchParams({select:"centro",sheet_id:"eq."+sheet,token_hash:"eq."+digest,ativa:"eq.true"});
 const auth=await fetch(url+"/rest/v1/vn_inv_planilhas_homolog?"+q,{headers:{apikey:key,Authorization:"Bearer "+key}});
 if(!auth.ok)return json({error:"Autenticação indisponível"},503);
 const cfg=(await auth.json())[0];if(!cfg)return json({error:"Credencial inválida"},401);
 try{
  const raw=await req.text();if(raw.length>18_000_000)return json({error:"Arquivo acima do limite"},413);
  const data=JSON.parse(raw);
  if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(data.id||""))throw Error("Identificador inválido");
  if(data.action==="status"){const result=await rpc("vn_inv_status_homolog",{p_sheet:sheet,p_hash:digest,p_id:data.id});return result?json(result):json({error:"Envio não encontrado"},404);}
  if(data.action!=="submit"||!Array.isArray(data.rows)||data.rows.length>30001)throw Error("Formato de envio inválido");
  const meta=identification(data.meta);const rows=importFinalRows(data.rows);
  if(!ready(rows)||!hasRecountAudit(rows))throw Error("Conclua as contagens, recontagens e validades.");
  if(rows.some(r=>r.center!==cfg.centro))throw Error("Centro diferente da loja cadastrada. Revise o relatório SAP.");
  const result=await rpc("vn_inv_receber_homolog",{p_sheet:sheet,p_hash:digest,p_id:data.id,p_meta:meta,p_rows:rows});return json(result);
 }catch(e){return json({error:e instanceof Error?e.message:"Falha no envio"},400);}
});