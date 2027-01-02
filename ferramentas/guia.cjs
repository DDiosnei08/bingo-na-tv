// Gera a página do guia, as regras e os PDFs do notebook. uso: node ferramentas/guia.cjs <playwright> <pasta das telas>
const fs=require('fs'),path=require('path');const {chromium}=require(process.argv[2]);const R=path.join(__dirname,'..'),T=process.argv[3];
const le=f=>fs.readFileSync(path.join(__dirname,f),'utf8'),J=JSON.parse(le('regras.json')),lis=j=>j.regras.map(r=>`<li>${r}</li>`).join('');
let h=le('guia.html').replace('<!--REGRAS-->',J.map(j=>`<div class="regra"><h3>${j.icone} ${j.nome}</h3><p>${j.resumo}</p><ul>${lis(j)}<li><b>Vale:</b> ${j.vale}.</li></ul></div>`).join('\n'));
for(const n of ['painel','tv','quiz'])h=h.replace(`src="${n}.jpg"`,`src="data:image/jpeg;base64,${fs.readFileSync(path.join(T,n+'.jpg')).toString('base64')}"`);
fs.writeFileSync(path.join(R,'docs/notebook/index.html'),h);
const r=le('regras.html').replace('<!--REGRAS-->',`<div class="capa" id="topo"><h1>📖 Regras dos jogos</h1><p>Toque no jogo para ver as regras dele.</p><nav>${J.map(j=>`<a href="#${j.id}">${j.icone}&nbsp; ${j.nome}</a>`).join('')}</nav></div>\n`+J.map(j=>`<section id="${j.id}"><h2>${j.icone} ${j.nome}</h2><p class="resumo">${j.resumo}</p><ol${j.regras.length<4?' class="curta"':''}>${lis(j)}</ol><p class="vale">Vale: ${j.vale}</p><a class="volta" href="#topo">↑ todos os jogos</a></section>`).join('\n'));
fs.mkdirSync(path.join(R,'docs/regras'),{recursive:true});fs.writeFileSync(path.join(R,'docs/regras/index.html'),r);
(async()=>{const b=await chromium.launch({channel:'msedge'}).catch(()=>chromium.launch());const pdf=async(html,arq)=>{const p=await b.newPage();await p.setContent(html);await p.pdf({path:path.join(R,'notebook',arq),preferCSSPageSize:true,printBackground:true})};
await Promise.all([pdf(h.replace('<body>','<body class="pdf">'),'PASSO-A-PASSO.pdf'),pdf(r,'REGRAS-DOS-JOGOS.pdf')]);await b.close()})();
