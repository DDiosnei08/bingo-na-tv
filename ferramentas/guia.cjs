// Gera a página do guia, o PDF e o ZIP do notebook. uso: node ferramentas/guia.cjs <playwright> <pasta das telas>
const fs=require('fs'),path=require('path');const {chromium}=require(process.argv[2]);const R=path.join(__dirname,'..'),T=process.argv[3];
let h=fs.readFileSync(path.join(__dirname,'guia.html'),'utf8');for(const n of ['painel','tv','quiz'])h=h.replace(`src="${n}.jpg"`,`src="data:image/jpeg;base64,${fs.readFileSync(path.join(T,n+'.jpg')).toString('base64')}"`);
fs.writeFileSync(path.join(R,'docs/notebook/index.html'),h);
(async()=>{const b=await chromium.launch({channel:'msedge',headless:true});const p=await b.newPage();await p.setContent(h.replace('<body>','<body class="pdf">'));await p.pdf({path:path.join(R,'notebook/PASSO-A-PASSO.pdf'),preferCSSPageSize:true,printBackground:true});await b.close()})();
