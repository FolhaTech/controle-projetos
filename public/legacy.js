/* Lógica da tela (cálculo de ROI, painel, lista, editor). Dados vêm de window.claude.use('db'), implementado sobre a API MySQL em lib/db-shim.ts */
new MutationObserver(()=>{for(const c of document.querySelectorAll('.stack td:not([data-l])')){let i=0,p=c;while(p=p.previousElementSibling)i+=p.colSpan;c.dataset.l=c.closest('table').rows[0].cells[i]?.textContent||''}}).observe(document,{childList:true,subtree:true});
{
const STATUS=['Ideia','Em análise','Aprovado','Em desenvolvimento','Homologação','Em produção','Concluído','Suspenso','Cancelado'];
const DEF_CFG={encargos:1,horasMes:160,taxa:12,horizonte:36};
const NUMF=['progresso','tManual','tAuto','execMes','execMesReal','salarioExec','outrosGanhos','devHorasEst','devHorasReal','salarioDev','investOutros','licencasMes','manutHorasMes','encargos','horasMes'];
const TXTF=['codigo','nome','descricao','area','cliente','tipo','tecnologia','prioridade','status','solicitante','dono','responsavel','equipe','dtSolicitacao','inicioPrev','inicioReal','entregaPrev','entregaReal','obs','links'];
const $=i=>document.getElementById(i);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const brl=new Intl.NumberFormat('pt-BR',{style:'currency',currency:'BRL',maximumFractionDigits:0});
const brl2=new Intl.NumberFormat('pt-BR',{style:'currency',currency:'BRL'});
const nf=new Intl.NumberFormat('pt-BR',{maximumFractionDigits:1});
const money=v=>v==null||!isFinite(v)?'—':brl.format(v);
const pct=v=>v==null||!isFinite(v)?'—':(Math.abs(v)>=100?nf.format(Math.round(v*100)):nf.format(v*100))+'%';
const num=v=>{const n=parseFloat(v);return isFinite(n)?n:0};
const fdate=s=>{if(!s)return '—';const [y,m,d]=s.split('-');return `${d}/${m}/${y}`};
const today=()=>{const d=new Date();return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`};

let db=null,cfg={...DEF_CFG},projects=new Map(),loaded=false,canWrite=true;
let state={view:'painel',editId:null,draft:null,mode:'prev',sort:'econAno',dir:'desc',f:{q:'',status:'',area:'',tipo:''}};

/* ---------- cálculo ---------- */
function calc(p,real){
  const enc=num(p.encargos)||num(cfg.encargos)||1;
  const hm=num(p.horasMes)||num(cfg.horasMes)||160;
  const vhExec=num(p.salarioExec)*enc/hm;
  const vhDev=num(p.salarioDev)*enc/hm;
  const exec=real&&p.execMesReal!=null&&p.execMesReal!==''?num(p.execMesReal):num(p.execMes);
  const devH=real&&p.devHorasReal!=null&&p.devHorasReal!==''?num(p.devHorasReal):num(p.devHorasEst);
  const hExec=Math.max(0,num(p.tManual)-num(p.tAuto))/60;
  const horasMes=hExec*exec;
  const benef=horasMes*vhExec+num(p.outrosGanhos);
  const custoRec=num(p.licencasMes)+num(p.manutHorasMes)*vhDev;
  const liq=benef-custoRec;
  const invest=devH*vhDev+num(p.investOutros);
  const n=Math.max(1,Math.round(num(cfg.horizonte)||36));
  const im=Math.pow(1+num(cfg.taxa)/100,1/12)-1;
  let vpl=-invest;for(let t=1;t<=n;t++)vpl+=liq/Math.pow(1+im,t);
  const roi=invest>0?(liq*n-invest)/invest:null;
  const payback=invest>0&&liq>0?invest/liq:(invest===0&&liq>0?0:null);
  let tir=null,tirMais=false;
  if(invest>0&&liq>0){
    const npv=r=>{let s=-invest;for(let t=1;t<=n;t++)s+=liq/Math.pow(1+r,t);return s};
    if(npv(0)<=0)tir=null;
    else if(npv(5)>0){tirMais=true}
    else{let lo=0,hi=5;for(let k=0;k<80;k++){const m=(lo+hi)/2;npv(m)>0?lo=m:hi=m}tir=Math.pow(1+lo,12)-1}
  }
  return {vhExec,vhDev,horasMes,benef,custoRec,liq,liqAno:liq*12,invest,roi,payback,vpl,tir,tirMais,n,exec,devH};
}
const fmtPay=m=>m==null?'não se paga':m===0?'imediato':m<1?`${nf.format(m*30)} dias`:`${nf.format(m)} meses`;
const fmtTir=c=>c.tirMais?'> 1.000% a.a.':c.tir==null?'—':(c.tir>10?'> 1.000% a.a.':pct(c.tir)+' a.a.');

/* ---------- status / toast ---------- */
function setSt(t,err){const s=$('st');s.textContent=t||'';s.classList.toggle('err',!!err)}
let tt;function toast(t){const e=$('toast');e.textContent=t;e.classList.add('on');clearTimeout(tt);tt=setTimeout(()=>e.classList.remove('on'),2600)}

/* ---------- roteamento ---------- */
function go(v){state.view=v;render()}
function fromHash(){const h=location.hash.slice(1);if(['painel','projetos','parametros','configuracoes'].includes(h)){state.view=h;state.editId=null;state.draft=null}else if(!state.draft)state.view='painel';render()}
addEventListener('hashchange',fromHash);

function render(){
  for(const v of ['painel','projetos','parametros','configuracoes','editor'])$('v-'+v).hidden=state.view!==v;
  document.querySelectorAll('nav a').forEach(a=>{if(a.dataset.v===state.view)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')});
  if(state.view==='painel')renderPainel();
  if(state.view==='projetos')renderLista();
  if(state.view==='parametros')renderCfg();
  if(state.view==='editor')renderEditor();
}

/* ---------- painel ---------- */
const ATIVOS=p=>!['Cancelado','Suspenso'].includes(p.status);
function renderPainel(){
  const all=[...projects.values()];
  const act=all.filter(ATIVOS).map(p=>({p,c:calc(p,false)}));
  if(!all.length){$('p-kpis').innerHTML='';$('p-rank').innerHTML=`<div class="empty">${loaded?'Nenhum projeto cadastrado ainda.':'Carregando…'}</div>`;$('p-pipe').innerHTML='';$('p-area').innerHTML='';$('p-prazos').tBodies[0].innerHTML='';$('p-sub').textContent='';$('p-title').textContent='Portfólio de projetos';return}
  const sum=f=>act.reduce((s,x)=>s+(f(x)||0),0);
  const liqAno=sum(x=>x.c.liqAno),inv=sum(x=>x.c.invest),horas=sum(x=>x.c.horasMes),vpl=sum(x=>x.c.vpl);
  const liqMes=liqAno/12;
  const pay=liqMes>0?inv/liqMes:null;
  const prod=all.filter(p=>p.status==='Em produção'||p.status==='Concluído').length;
  $('p-title').textContent=`${money(liqAno)} de economia líquida por ano`;
  $('p-sub').textContent=`Soma dos ${act.length} projetos ativos (exclui suspensos e cancelados), cenário previsto, horizonte de ${cfg.horizonte} meses.`;
  const k=[['Investimento total',money(inv)],['Payback do portfólio',fmtPay(pay)],[`VPL em ${cfg.horizonte} meses`,money(vpl),1],['Horas liberadas por mês',nf.format(horas)+' h'],['Equivalente em pessoas',nf.format(horas/(num(cfg.horasMes)||160))+' FTE'],['Concluídos ou em produção',`${prod} de ${all.length}`]];
  $('p-kpis').innerHTML=k.map(([l,v,h])=>`<div class="kpi${h?' hl':''}"><div class="v">${esc(v)}</div><div class="l">${esc(l)}</div></div>`).join('');
  const rk=act.slice().sort((a,b)=>b.c.liqAno-a.c.liqAno);const mx=Math.max(1,...rk.map(x=>x.c.liqAno));
  $('p-rank').innerHTML=rk.map(x=>`<div class="bar" title="${esc(x.p.nome)}"><span class="n">${esc(x.p.nome)}</span><span class="t"><i style="width:${Math.max(0,x.c.liqAno/mx*100)}%"></i></span><span class="x">${esc(money(x.c.liqAno))}</span></div>`).join('');
  const cnt=STATUS.map(s=>[s,all.filter(p=>p.status===s).length]).filter(x=>x[1]);
  $('p-pipe').innerHTML=cnt.map(([s,n])=>`<div><b>${n}</b><span>${esc(s)}</span></div>`).join('');
  const ar={};act.forEach(x=>{const a=x.p.area||'Sem área';ar[a]=(ar[a]||0)+x.c.liqAno});
  const al=Object.entries(ar).sort((a,b)=>b[1]-a[1]);const am=Math.max(1,...al.map(x=>x[1]));
  $('p-area').innerHTML=al.map(([a,v])=>`<div class="bar"><span class="n">${esc(a)}</span><span class="t"><i style="width:${Math.max(0,v/am*100)}%"></i></span><span class="x">${esc(money(v))}</span></div>`).join('');
  const td=today();
  const pr=all.filter(p=>p.entregaPrev&&!['Em produção','Concluído','Cancelado'].includes(p.status)).sort((a,b)=>a.entregaPrev.localeCompare(b.entregaPrev));
  $('p-prazos').tBodies[0].innerHTML=pr.length?pr.map(p=>{const late=p.entregaPrev<td&&!p.entregaReal;return `<tr data-id="${esc(p.id)}"><td>${esc(p.nome)}</td><td>${tag(p.status)}</td><td>${esc(p.responsavel||'—')}</td><td>${esc(fdate(p.entregaPrev))}</td><td style="color:${late?'var(--neg)':'inherit'}">${late?'Atrasado':'No prazo'}</td></tr>`}).join(''):`<tr><td colspan="5" class="note">Nenhum projeto em andamento com entrega prevista.</td></tr>`;
}
function tag(s){const c=s==='Em produção'||s==='Concluído'?'prod':s==='Em desenvolvimento'?'dev':'';return `<span class="tag ${c}">${esc(s||'—')}</span>`}

/* ---------- lista ---------- */
const COLS=[['codigo','Código'],['nome','Projeto'],['area','Área'],['status','Status'],['responsavel','Responsável'],['entregaPrev','Entrega prev.'],['econAno','Economia líq./ano',1],['invest','Investimento',1],['roi','ROI',1],['payback','Payback',1]];
function fillSel(id,vals,label){const s=$(id),cur=s.value;s.innerHTML=`<option value="">${label}</option>`+vals.map(v=>`<option>${esc(v)}</option>`).join('');s.value=vals.includes(cur)?cur:''}
function uniq(f){return [...new Set([...projects.values()].map(p=>p[f]).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'pt-BR'))}
function rows(){
  const f=state.f,q=f.q.trim().toLowerCase();
  return [...projects.values()].filter(p=>(!f.status||p.status===f.status)&&(!f.area||p.area===f.area)&&(!f.tipo||p.tipo===f.tipo)&&(!q||[p.nome,p.codigo,p.cliente,p.responsavel,p.area,p.descricao,p.tecnologia].join(' ').toLowerCase().includes(q)))
    .map(p=>{const c=calc(p,false);return {p,c,k:{...p,econAno:c.liqAno,invest:c.invest,roi:c.roi??-Infinity,payback:c.payback??Infinity}}});
}
function renderLista(){
  fillSel('f-status',STATUS,'Todos');fillSel('f-area',uniq('area'),'Todas');fillSel('f-tipo',uniq('tipo'),'Todos');
  $('f-status').value=state.f.status;$('f-area').value=state.f.area;$('f-tipo').value=state.f.tipo;$('f-q').value!==state.f.q&&($('f-q').value=state.f.q);
  const t=$('t-list');
  t.tHead.innerHTML='<tr>'+COLS.map(([k,l,n])=>`<th class="${n?'num':''}" aria-sort="${state.sort===k?(state.dir==='asc'?'ascending':'descending'):'none'}"><button data-sort="${k}">${l}${state.sort===k?(state.dir==='asc'?' ↑':' ↓'):''}</button></th>`).join('')+'</tr>';
  const r=rows();const d=state.dir==='asc'?1:-1,s=state.sort;
  r.sort((a,b)=>{const x=a.k[s],y=b.k[s];if(typeof x==='number'||typeof y==='number')return ((x??-Infinity)-(y??-Infinity))*d||0;return String(x||'').localeCompare(String(y||''),'pt-BR')*d});
  t.tBodies[0].innerHTML=r.length?r.map(({p,c})=>`<tr data-id="${esc(p.id)}" tabindex="0"><td style="white-space:nowrap">${esc(p.codigo||'')}</td><td><strong>${esc(p.nome)}</strong>${p.cliente?`<div class="note">${esc(p.cliente)}</div>`:''}</td><td>${esc(p.area||'')}</td><td>${tag(p.status)}${p.progresso!=null&&p.progresso!==''&&!['Em produção','Concluído'].includes(p.status)?`<div class="prog" title="${esc(p.progresso)}%"><i style="width:${Math.min(100,num(p.progresso))}%"></i></div>`:''}</td><td>${esc(p.responsavel||'')}</td><td>${esc(p.entregaPrev?fdate(p.entregaPrev):'')}</td><td class="num">${esc(money(c.liqAno))}</td><td class="num">${esc(money(c.invest))}</td><td class="num">${esc(pct(c.roi))}</td><td class="num">${esc(fmtPay(c.payback))}</td></tr>`).join(''):`<tr><td colspan="${COLS.length}" class="empty">${loaded?'Nenhum projeto encontrado.':'Carregando…'}</td></tr>`;
  $('l-count').textContent=loaded?`${r.length} de ${projects.size} projetos. Valores no cenário previsto. Clique em um projeto para abrir a ficha.`:'';
  $('b-new').disabled=!canWrite||!db;
}
$('t-list').addEventListener('click',e=>{const b=e.target.closest('button[data-sort]');if(b){const k=b.dataset.sort;if(state.sort===k)state.dir=state.dir==='asc'?'desc':'asc';else{state.sort=k;state.dir=['econAno','invest','roi'].includes(k)?'desc':'asc'}renderLista();return}const tr=e.target.closest('tr[data-id]');if(tr)openEditor(tr.dataset.id)});
$('t-list').addEventListener('keydown',e=>{if(e.key==='Enter'){const tr=e.target.closest('tr[data-id]');if(tr)openEditor(tr.dataset.id)}});
$('p-prazos').addEventListener('click',e=>{const tr=e.target.closest('tr[data-id]');if(tr)openEditor(tr.dataset.id)});
for(const k of ['status','area','tipo'])$('f-'+k).addEventListener('change',e=>{state.f[k]=e.target.value;renderLista()});
$('f-q').addEventListener('input',e=>{state.f.q=e.target.value;renderLista()});
$('f-clear').addEventListener('click',()=>{state.f={q:'',status:'',area:'',tipo:''};$('f-q').value='';renderLista()});
$('b-new').addEventListener('click',()=>openEditor(null));

/* ---------- export ---------- */
$('b-export').addEventListener('click',async()=>{
  const r=rows();
  const H=['Código','Projeto','Descrição','Área','Cliente','Tipo','Tecnologia','Prioridade','Status','Solicitante','Dono do processo','Responsável','Equipe','Solicitação','Início previsto','Início real','Entrega prevista','Entrega real','% concluído','Tempo manual (min)','Tempo com automação (min)','Execuções/mês prev.','Execuções/mês real','Salário executor','Outros ganhos/mês','Horas dev est.','Horas dev real','Salário dev','Outros investimentos','Licenças/mês','Manutenção h/mês','Horas liberadas/mês','Benefício/mês','Custo recorrente/mês','Economia líquida/mês','Economia líquida/ano','Investimento','ROI %','Payback (meses)','VPL','TIR a.a. %','ROI realizado %','Payback realizado (meses)'];
  const n2=v=>v==null||!isFinite(v)?'':String(Math.round(v*100)/100).replace('.',',');
  const cell=v=>{v=String(v??'');return /[;"\n\r]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v};
  const L=[H.join(';')];
  for(const {p,c} of r){const re=calc(p,true);L.push([p.codigo,p.nome,p.descricao,p.area,p.cliente,p.tipo,p.tecnologia,p.prioridade,p.status,p.solicitante,p.dono,p.responsavel,p.equipe,fdate(p.dtSolicitacao),fdate(p.inicioPrev),fdate(p.inicioReal),fdate(p.entregaPrev),fdate(p.entregaReal),n2(p.progresso),n2(p.tManual),n2(p.tAuto),n2(p.execMes),n2(p.execMesReal),n2(p.salarioExec),n2(p.outrosGanhos),n2(p.devHorasEst),n2(p.devHorasReal),n2(p.salarioDev),n2(p.investOutros),n2(p.licencasMes),n2(p.manutHorasMes),n2(c.horasMes),n2(c.benef),n2(c.custoRec),n2(c.liq),n2(c.liqAno),n2(c.invest),n2(c.roi==null?null:c.roi*100),n2(c.payback),n2(c.vpl),c.tirMais?'>1000':n2(c.tir==null?null:c.tir*100),n2(re.roi==null?null:re.roi*100),n2(re.payback)].map(x=>cell(x==='—'?'':x)).join(';'))}
  const csv='\ufeff'+L.join('\r\n');
  try{const dl=await window.claude.use('downloads');await dl.save({filename:`projetos-roi-${today()}.csv`,data:csv});toast('Arquivo gerado.')}catch{toast('Não foi possível exportar.')}
});

/* ---------- parâmetros ---------- */
function renderCfg(){$('c-encargos').value=cfg.encargos;$('c-horas').value=cfg.horasMes;$('c-taxa').value=cfg.taxa;$('c-horiz').value=cfg.horizonte;$('c-save').disabled=!canWrite||!db}
$('c-save').addEventListener('click',async()=>{
  const c={encargos:num($('c-encargos').value)||1,horasMes:num($('c-horas').value)||160,taxa:num($('c-taxa').value),horizonte:Math.max(1,Math.round(num($('c-horiz').value)||36))};
  try{$('c-save').disabled=true;await db.doc('config/geral').set(c);cfg=c;toast('Parâmetros salvos.')}catch(e){writeErr(e)}finally{$('c-save').disabled=!canWrite}
});

/* ---------- editor ---------- */
function openEditor(id){
  const p=id?projects.get(id):null;
  state.editId=id;state.mode=p&&['Em produção','Concluído'].includes(p.status)?'real':'prev';
  state.draft=p?{...p}:{status:'Ideia',prioridade:'Média',dtSolicitacao:today(),codigo:nextCode()};
  state.view='editor';render();scrollTo(0,0);
}
function nextCode(){let m=0;for(const p of projects.values()){const x=/(\d+)\s*$/.exec(p.codigo||'');if(x)m=Math.max(m,+x[1])}return 'PRJ-'+String(m+1).padStart(3,'0')}
function renderEditor(){
  const d=state.draft||{};
  $('status').innerHTML=STATUS.map(s=>`<option>${esc(s)}</option>`).join('');
  for(const [id,f] of [['dl-area','area'],['dl-cliente','cliente'],['dl-tipo','tipo']])$(id).innerHTML=uniq(f).map(v=>`<option value="${esc(v)}">`).join('');
  for(const f of [...TXTF,...NUMF]){const e=$(f);if(!e)continue;const v=d[f];e.value=v==null?'':v}
  if(!d.status)$('status').value='Ideia';
  $('e-title').textContent=state.editId?(d.nome||'Projeto'):'Novo projeto';
  $('e-del').hidden=!state.editId;
  $('e-save').disabled=!canWrite||!db;$('e-del').disabled=!canWrite||!db;
  renderCalc();
}
function readForm(){const d={...(state.draft||{})};for(const f of TXTF){d[f]=$(f).value.trim()}for(const f of NUMF){const v=$(f).value;d[f]=v===''?null:num(v)}return d}
function renderCalc(){
  const d=state.draft||{};const real=state.mode==='real';const c=calc(d,real);
  $('m-prev').setAttribute('aria-pressed',!real);$('m-real').setAttribute('aria-pressed',real);
  $('k-roilabel').textContent=`ROI em ${c.n} meses (${real?'realizado':'previsto'})`;
  $('k-roi').textContent=pct(c.roi);
  const it=[['Horas liberadas/mês',nf.format(c.horasMes)+' h'],['Custo-hora executor',brl2.format(c.vhExec)],['Benefício/mês',money(c.benef)],['Custo recorrente/mês',money(c.custoRec)],['Economia líquida/mês',money(c.liq)],['Economia líquida/ano',money(c.liqAno)],0,['Investimento',money(c.invest)],['Payback',fmtPay(c.payback)],[`VPL (${cfg.taxa}% a.a.)`,money(c.vpl)],['TIR',fmtTir(c)]];
  $('k-dl').innerHTML=it.map(x=>x?`<dt>${esc(x[0])}</dt><dd>${esc(x[1])}</dd>`:'<div class="sep"></div>').join('');
  const w=[];
  if(!num(d.tAuto)&&num(d.tManual))w.push('Tempo com automação está zerado: considere conferência e exceções.');
  if(!num(d.licencasMes)&&!num(d.manutHorasMes))w.push('Sem custos recorrentes (licenças, manutenção).');
  if((num(d.encargos)||num(cfg.encargos))<=1)w.push('Fator de encargos 1,0: o custo-hora usa só o salário.');
  if(real&&(d.execMesReal==null||d.execMesReal==='')&&(d.devHorasReal==null||d.devHorasReal===''))w.push('Sem dados realizados: mostrando os valores previstos.');
  $('k-warn').innerHTML=w.map(x=>'• '+esc(x)).join('<br>');
}
$('ef').addEventListener('input',()=>{state.draft=readForm();renderCalc()});
$('ef').addEventListener('change',()=>{state.draft=readForm();renderCalc()});
$('ef').addEventListener('submit',e=>e.preventDefault());
$('m-prev').addEventListener('click',()=>{state.mode='prev';renderCalc()});
$('m-real').addEventListener('click',()=>{state.mode='real';renderCalc()});
function closeEditor(){state.draft=null;state.editId=null;const v=location.hash.slice(1);state.view=['painel','projetos','parametros','configuracoes'].includes(v)?v:'projetos';if(state.view==='parametros')state.view='projetos';render()}
$('e-cancel').addEventListener('click',closeEditor);
$('e-save').addEventListener('click',async()=>{
  const d=readForm();
  if(!d.nome){$('nome').focus();toast('Informe o nome do projeto.');return}
  const id=state.editId||('p'+Date.now().toString(36)+Math.random().toString(36).slice(2,6));
  const body={...d,id,atualizadoEm:new Date().toISOString()};if(!body.criadoEm)body.criadoEm=body.atualizadoEm;
  for(const k in body)if(body[k]===undefined)delete body[k];
  try{$('e-save').disabled=true;await db.collection('projetos').doc(id).set(body);projects.set(id,body);toast('Projeto salvo.');closeEditor()}catch(e){writeErr(e)}finally{$('e-save').disabled=!canWrite}
});
let delArm=0;
$('e-del').addEventListener('click',async()=>{
  if(Date.now()-delArm>4000){delArm=Date.now();$('e-del').textContent='Confirmar exclusão';setTimeout(()=>{$('e-del').textContent='Excluir'},4000);return}
  try{await db.collection('projetos').doc(state.editId).delete();projects.delete(state.editId);toast('Projeto excluído.');$('e-del').textContent='Excluir';closeEditor()}catch(e){writeErr(e)}
});
function writeErr(e){if(e&&e.code==='invalid_argument'){canWrite=false;setSt('Você não tem permissão de escrita.',true);render()}else setSt('Não foi possível salvar agora. Tente de novo em instantes.',true)}

/* ---------- início ---------- */
function start(){
  const h=location.hash.slice(1);if(['painel','projetos','parametros','configuracoes'].includes(h))state.view=h;
  render();connect();
}

/* ---------- banco ---------- */
async function connect(){
  let timer=setTimeout(()=>setSt(loaded?'Os dados podem estar desatualizados.':'Não foi possível alcançar os dados ainda. Aguarde ou recarregue.',true),10000);
  try{db=await window.claude.use('db')}catch{db=null}
  if(!db){clearTimeout(timer);setSt('Banco de dados indisponível.',true);render();return}
  db.doc('config/geral').onSnapshot(s=>{if(s.exists){cfg={...DEF_CFG,...s.data()}}render()},()=>{});
  db.collection('projetos').onSnapshot(s=>{
    const m=new Map();for(const d of s.docs){const x=d.data();m.set(d.id,{...x,id:d.id})}projects=m;
    loaded=true;clearTimeout(timer);setSt('');
    if(state.view!=='editor')render();
  },e=>{clearTimeout(timer);setSt('Não foi possível carregar os projetos.',true)});
}

start();
}
