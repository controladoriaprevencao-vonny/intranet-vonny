/* Leitura de Excel fora da thread da interface. Não envia arquivos a serviços externos. */
self.window=self;
self.onmessage=async({data:file})=>{
 const etapa=msg=>self.postMessage({tipo:"etapa",msg});
 try{
  etapa("Serafim está preparando o leitor de Excel...");
  await import("./auditoria-deposito.js?v=20261202-v8-transito-serafim");
  const XLSX=await import("https://cdn.sheetjs.com/xlsx-0.20.3/package/xlsx.mjs");
  etapa("Lendo e descompactando o relatório SAP...");
  const wb=XLSX.read(await file.arrayBuffer(),{type:"array",cellFormula:false,sheetRows:1048576,dense:true});
  const found=[];
  for(const name of wb.SheetNames){
   etapa("Validando colunas e classificando depósitos na aba "+name+"...");
   const sheet=wb.Sheets[name];
   const raw=XLSX.utils.sheet_to_json(sheet,{header:1,raw:true,defval:"",blankrows:true});
   const fmt=XLSX.utils.sheet_to_json(sheet,{header:1,raw:false,defval:"",blankrows:true});
   if(raw.length>1048576)throw Error("Arquivo acima do limite de linhas do Excel.");
   try{found.push({name,...self.vnAuditoriaDepositoCore.parse(raw,fmt)});}catch(e){if(!e.message.startsWith("Cabeçalho"))throw e;}
  }
  if(found.length!==1)throw Error(found.length?"Mais de uma aba contém o modelo SAP. Mantenha apenas uma aba de dados.":"Nenhuma aba contém as 10 colunas esperadas.");
  etapa("Entregando os registros validados para a intranet...");
  self.postMessage({tipo:"ok",dados:found[0]});
 }catch(e){self.postMessage({tipo:"erro",msg:e.message||"Falha na leitura do Excel."});}
};