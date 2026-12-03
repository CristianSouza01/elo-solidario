/* Elo Solidário — app de doações perto de casa.
 * Firebase: Authentication (Google e e-mail/senha) + Cloud Firestore.
 * As regras de segurança ficam em firestore.rules; o código de retirada é conferido lá, no servidor.
 */
'use strict';
const CFG = window.ELO_CONFIG || {};

/* ---------- dados fixos ---------- */
const CATS=['Roupas','Alimentos','Móveis','Escolar','Eletrodomésticos','Higiene','Outros'];
const ESTADOS=['Novo','Bom','Usado'];
const HORARIOS=['Dias úteis, à noite','Sábado de manhã','Sábado à tarde','Domingo'];
const DIAS=['Sábado','Domingo','Qualquer dia'];
const UI={home:'M3 11l9-8 9 8v9a1 1 0 01-1 1h-5v-6H9v6H4a1 1 0 01-1-1z',plus:'M12 3a9 9 0 100 18 9 9 0 000-18zM12 8v8M8 12h8',heart:'M12 20s-8-5-8-11a4.5 4.5 0 018-2.8A4.5 4.5 0 0120 9c0 6-8 11-8 11z',bag:'M5 8h14l-1 12H6zM9 8V6a3 3 0 016 0v2',back:'M15 5l-7 7 7 7',send:'M4 12l16-8-6 16-3-7z',check:'M5 12l5 5 9-10',trash:'M5 7h14M9 7V4h6v3M7 7l1 13h8l1-13',truck:'M2 7h11v9H2zM13 10h5l3 3v3h-8zM6 19a2 2 0 100-4 2 2 0 000 4zM17 19a2 2 0 100-4 2 2 0 000 4z',star:'M12 3l2.7 5.7 6.3.8-4.6 4.3 1.2 6.2L12 17l-5.6 3 1.2-6.2L3 9.5l6.3-.8z',user:'M12 12a4 4 0 100-8 4 4 0 000 8zM4 21a8 8 0 0116 0',pin:'M12 21s-7-6.2-7-11.5a7 7 0 0114 0C19 14.8 12 21 12 21zM12 12a2.5 2.5 0 100-5 2.5 2.5 0 000 5z',cam:'M4 8h3l2-3h6l2 3h3v11H4zM12 17a4 4 0 100-8 4 4 0 000 8z',down:'M12 4v11M7 10l5 5 5-5M5 20h14',x:'M6 6l12 12M18 6L6 18'};
const svg=(d,s=24,fill='none')=>`<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="${fill}" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
const LOGO=`<svg class="logo" width="38" height="24" viewBox="0 0 38 24" fill="none" stroke="currentColor" stroke-width="3" aria-hidden="true"><circle cx="13" cy="12" r="9"/><circle cx="25" cy="12" r="9"/></svg>`;
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

/* Bairros com o ponto central aproximado (lat, lng). A distância é sempre entre centros de bairro: ninguém expõe endereço. */
const BAIRROS={'Sé':[-23.5505,-46.6333],'República':[-23.5440,-46.6420],'Bela Vista':[-23.5610,-46.6470],'Consolação':[-23.5530,-46.6600],'Liberdade':[-23.5590,-46.6340],'Bom Retiro':[-23.5280,-46.6380],'Barra Funda':[-23.5260,-46.6650],'Cambuci':[-23.5660,-46.6200],'Vila Mariana':[-23.5890,-46.6340],'Moema':[-23.6010,-46.6640],'Saúde':[-23.6180,-46.6390],'Jabaquara':[-23.6460,-46.6410],'Ipiranga':[-23.5890,-46.6060],'Pinheiros':[-23.5670,-46.6930],'Vila Madalena':[-23.5530,-46.6910],'Perdizes':[-23.5360,-46.6770],'Lapa':[-23.5270,-46.7040],'Butantã':[-23.5710,-46.7080],'Morumbi':[-23.6000,-46.7200],'Itaim Bibi':[-23.5850,-46.6760],'Brooklin':[-23.6120,-46.6930],'Santo Amaro':[-23.6540,-46.7090],'Campo Limpo':[-23.6420,-46.7590],'Capão Redondo':[-23.6680,-46.7790],'Cidade Ademar':[-23.6740,-46.6510],'Grajaú':[-23.7600,-46.6800],'Parelheiros':[-23.8200,-46.7300],'Mooca':[-23.5590,-46.5990],'Brás':[-23.5440,-46.6160],'Belém':[-23.5420,-46.5880],'Tatuapé':[-23.5400,-46.5760],'Penha':[-23.5260,-46.5440],'Vila Prudente':[-23.5830,-46.5800],'Sapopemba':[-23.6000,-46.5160],'Itaquera':[-23.5390,-46.4590],'Guaianases':[-23.5410,-46.4120],'São Mateus':[-23.6110,-46.4770],'Cidade Tiradentes':[-23.5820,-46.4020],'Ermelino Matarazzo':[-23.4990,-46.4810],'São Miguel Paulista':[-23.4980,-46.4440],'Itaim Paulista':[-23.4990,-46.3990],'Vila Maria':[-23.5130,-46.5830],'Santana':[-23.5010,-46.6250],'Tucuruvi':[-23.4800,-46.6040],'Jaçanã':[-23.4630,-46.5830],'Casa Verde':[-23.5110,-46.6620],'Freguesia do Ó':[-23.4990,-46.6970],'Brasilândia':[-23.4630,-46.6870],'Pirituba':[-23.4870,-46.7260],'Perus':[-23.4040,-46.7530],'Guarulhos (Centro)':[-23.4630,-46.5330],'Vila Galvão':[-23.4540,-46.5650],'Macedo':[-23.4800,-46.5500],'Taboão (Guarulhos)':[-23.4290,-46.5180],'Cumbica':[-23.4480,-46.4870],'Bonsucesso (Guarulhos)':[-23.4220,-46.4180],'Pimentas':[-23.4390,-46.4140],'Osasco':[-23.5320,-46.7920],'Carapicuíba':[-23.5230,-46.8400],'Barueri':[-23.5110,-46.8760],'Taboão da Serra':[-23.6260,-46.7920],'Santo André':[-23.6630,-46.5380],'São Bernardo do Campo':[-23.6940,-46.5650],'São Caetano do Sul':[-23.6230,-46.5510],'Diadema':[-23.6860,-46.6230],'Mogi das Cruzes':[-23.5230,-46.1880]};
const norm=s=>String(s||'').normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().replace(/\s*\(.*?\)\s*/g,' ').trim();
const BIDX={};Object.keys(BAIRROS).forEach(k=>{BIDX[norm(k)]=k});BIDX['guarulhos']='Guarulhos (Centro)';BIDX['centro']='Sé';
const coord=b=>{const k=BIDX[norm(b)];return k?{lat:BAIRROS[k][0],lng:BAIRROS[k][1],nome:k}:null};
const achaEmTexto=t=>{const n=' '+norm(t).replace(/[^a-z0-9]+/g,' ')+' ';let best=null;for(const k in BIDX)if(k.length>3&&n.includes(' '+k+' ')&&(!best||k.length>best.length))best=k;return best?coord(BIDX[best]):null};
function km(a,b){const r=Math.PI/180,dLa=(b.lat-a.lat)*r,dLo=(b.lng-a.lng)*r,x=Math.sin(dLa/2)**2+Math.cos(a.lat*r)*Math.cos(b.lat*r)*Math.sin(dLo/2)**2;return 6371*2*Math.asin(Math.sqrt(x))}
const fmtKm=d=>d<0.5?'bem pertinho':d<1?`a ${Math.round(d*10)*100} m`:`a ${d.toFixed(d<10?1:0).replace('.',',')} km`;

/* Itens de exemplo: ficam no código, não no banco. A reserva de teste fica guardada só para quem testou. */
const EX_DATA=Date.UTC(2026,9,28,12);
const EXEMPLOS=[
  {id:'exemplo-casaco',titulo:'Casaco de moletom infantil',categoria:'Roupas',estado:'Bom',tamanho:'8 anos',descricao:'Moletom com capuz, quentinho, sem manchas. Serviu por um inverno só.',bairro:'Tatuapé',lat:-23.54,lng:-46.576,ponto:'Metrô Tatuapé, saída do shopping',retirada:['Sábado de manhã','Dias úteis, à noite']},
  {id:'exemplo-cesta',titulo:'Cesta com arroz, feijão e óleo',categoria:'Alimentos',estado:'Novo',tamanho:'',descricao:'5 kg de arroz, 2 kg de feijão e 1 óleo de soja. Tudo lacrado e dentro da validade.',bairro:'Penha',lat:-23.526,lng:-46.544,ponto:'Metrô Penha, saída da Rua Gonçalo Nunes',retirada:['Domingo']},
  {id:'exemplo-cadeira',titulo:'Cadeira de escritório',categoria:'Móveis',estado:'Usado',tamanho:'',descricao:'Cadeira giratória com regulagem de altura. O tecido do assento está um pouco gasto.',bairro:'Santana',lat:-23.501,lng:-46.625,ponto:'Portaria do prédio, perto do Metrô Santana',retirada:['Dias úteis, à noite','Sábado à tarde']},
  {id:'exemplo-escolar',titulo:'Kit escolar: cadernos e estojo',categoria:'Escolar',estado:'Novo',tamanho:'',descricao:'4 cadernos de 96 folhas, estojo com lápis, borracha e canetas.',bairro:'Vila Mariana',lat:-23.589,lng:-46.634,ponto:'Metrô Vila Mariana',retirada:['Sábado à tarde']},
  {id:'exemplo-microondas',titulo:'Micro-ondas 20 litros',categoria:'Eletrodomésticos',estado:'Bom',tamanho:'',descricao:'Funcionando perfeitamente, 110 V. Trocamos por um maior.',bairro:'Mooca',lat:-23.559,lng:-46.599,ponto:'Portaria do prédio, perto do Metrô Bresser-Mooca',retirada:['Sábado de manhã']},
  {id:'exemplo-higiene',titulo:'Kit de higiene: sabonete, pasta e escova',categoria:'Higiene',estado:'Novo',tamanho:'',descricao:'6 sabonetes, 3 pastas de dente e 4 escovas, tudo lacrado.',bairro:'Guarulhos (Centro)',lat:-23.463,lng:-46.533,ponto:'Terminal de ônibus do Centro de Guarulhos',retirada:['Dias úteis, à noite']},
  {id:'exemplo-lencol',titulo:'Jogo de lençol de casal',categoria:'Outros',estado:'Bom',tamanho:'Casal',descricao:'Lençol, elástico e duas fronhas, 100% algodão. Lavado e passado.',bairro:'Pinheiros',lat:-23.567,lng:-46.693,ponto:'Metrô Faria Lima',retirada:['Domingo','Sábado à tarde']},
  {id:'exemplo-tenis',titulo:'Tênis infantil nº 30',categoria:'Roupas',estado:'Bom',tamanho:'30',descricao:'Tênis com velcro, solado inteiro. Ficou pequeno.',bairro:'Vila Galvão',lat:-23.454,lng:-46.565,ponto:'Lago dos Patos, entrada principal',retirada:['Sábado de manhã','Domingo']}
].map((x,i)=>({...x,exemplo:true,doadorId:'exemplo',status:'disponivel',criadoEm:EX_DATA-i*60000}));

/* Ilustrações por categoria */
const ILU={
  Roupas:'<path class="s" d="M60 30v-5a6 6 0 1 0-6-6"/><path class="a" d="M42 36l11-5c2 5 12 5 14 0l11 5 14 14-11 9-6-5v42H45V54l-6 5-11-9z"/><rect class="d" x="45" y="66" width="30" height="7"/><path class="s" d="M42 36l11-5c2 5 12 5 14 0l11 5 14 14-11 9-6-5v42H45V54l-6 5-11-9z"/>',
  Alimentos:'<path class="d" d="M36 52c0-11 9-18 20-18s20 7 20 18z"/><path class="s" d="M36 52c0-11 9-18 20-18s20 7 20 18M48 40l-3 7M58 38l-2 8"/><circle class="a" cx="78" cy="46" r="11"/><path class="e" d="M78 35c2-6 7-8 11-7-1 5-6 8-11 7z"/><path class="b" d="M32 52h56l-5 46H37z"/><path class="s" d="M32 52h56l-5 46H37zM33 62h54"/>',
  'Móveis':'<rect class="a" x="28" y="40" width="64" height="30" rx="9"/><rect class="a" x="18" y="56" width="18" height="32" rx="8"/><rect class="a" x="84" y="56" width="18" height="32" rx="8"/><rect class="d" x="34" y="64" width="52" height="18" rx="5"/><path class="s" d="M28 56V49a9 9 0 0 1 9-9h46a9 9 0 0 1 9 9v7M26 88h68M26 88a8 8 0 0 1-8-8V64a8 8 0 0 1 16 0v4h52v-4a8 8 0 0 1 16 0v16a8 8 0 0 1-8 8M30 88v8M90 88v8"/>',
  Escolar:'<rect class="a" x="26" y="76" width="68" height="16" rx="3"/><rect class="c" x="32" y="60" width="60" height="16" rx="3"/><rect class="b" x="28" y="44" width="62" height="16" rx="3"/><path class="s" d="M29 76h65v16H29a3 3 0 0 1-3-3v-10a3 3 0 0 1 3-3zM35 60h57v16H35M31 44h59v16H31M82 44v16M38 76v16"/><circle class="a" cx="58" cy="32" r="9"/><path class="e" d="M58 23c1-5 5-7 8-6-1 4-4 6-8 6z"/>',
  'Eletrodomésticos':'<rect class="c" x="18" y="36" width="84" height="54" rx="9"/><rect class="d" x="27" y="45" width="50" height="36" rx="5"/><rect class="d" x="84" y="66" width="10" height="5" rx="2"/><path class="s" d="M27 45h50v36H27zM18 45a9 9 0 0 1 9-9h66a9 9 0 0 1 9 9v36a9 9 0 0 1-9 9H27a9 9 0 0 1-9-9zM28 90v6M92 90v6M36 52l8 8M48 52l14 14"/><circle class="s" cx="89" cy="51" r="3"/>',
  Higiene:'<rect class="d" x="36" y="38" width="16" height="12" rx="2"/><path class="s" d="M44 38V28h12"/><rect class="c" x="28" y="50" width="32" height="48" rx="9"/><rect class="d" x="35" y="64" width="18" height="14" rx="3"/><path class="s" d="M36 38h16v12H36zM37 50h14a9 9 0 0 1 9 9v30a9 9 0 0 1-9 9H37a9 9 0 0 1-9-9V59a9 9 0 0 1 9-9z"/><rect class="a" x="64" y="78" width="34" height="20" rx="9"/><path class="s" d="M73 78h16a9 9 0 0 1 0 20H73a9 9 0 0 1 0-20z"/><circle class="s" cx="78" cy="64" r="5"/><circle class="s" cx="91" cy="54" r="4"/><circle class="s" cx="72" cy="50" r="3"/>',
  Outros:'<path class="b" d="M28 50l32 13 32-13v36L60 100 28 86z"/><path class="d" d="M28 50l32-13 32 13-32 13z"/><path class="s" d="M28 50l32-13 32 13-32 13zM28 50v36l32 14 32-14V50M60 63v37M44 43l32 13v10"/><path class="a" d="M60 34s-8-5-8-10a4 4 0 0 1 8-2 4 4 0 0 1 8 2c0 5-8 10-8 10z"/>'
};
const ilu=c=>`<svg viewBox="0 0 120 120" aria-hidden="true">${ILU[c]||ILU.Outros}</svg>`;

/* ---------- estado ---------- */
const app=document.getElementById('app');
const S={ready:false,cfgErr:null,auth:null,db:null,authReady:false,authBusy:false,user:null,uid:null,
  real:[],items:[],loaded:false,loadErr:false,perfis:{},perfisLoaded:false,transp:{},codReal:{},ex:{},lista:[],fotos:{},
  chat:null,chatUnsub:null,tab:'vitrine',view:null,modal:null,busy:false,composing:false,gps:null,instalar:null};
const draft={cat:'Todos',sac:'recebidos',raio:'Qualquer distância',modo:'entrar'};
const ls={get:k=>{try{return localStorage.getItem(k)}catch(e){return null}},set:(k,v)=>{try{localStorage.setItem(k,v)}catch(e){}}};
const FV=()=>firebase.firestore.FieldValue;

const nome=id=>id==='exemplo'?'Doador de exemplo':(S.perfis[id]&&S.perfis[id].nome)||'Alguém';
const item=id=>S.items.find(i=>i.id===id);
const dia=ms=>ms?new Date(ms).toLocaleDateString('pt-BR',{day:'2-digit',month:'short'}):'';
const hora=ms=>new Date(ms).toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'});
const codigoDe=it=>it.exemplo?(S.ex[it.id]||{}).codigo:S.codReal[it.id];
const exRef=id=>S.db.collection('data/users/'+S.uid).doc('ex_'+id);
let tt;function toast(m){const t=document.getElementById('toast');t.textContent=m;t.hidden=false;clearTimeout(tt);tt=setTimeout(()=>t.hidden=true,4000)}

function itemCoord(it){
  if(typeof it.lat==='number')return{lat:it.lat,lng:it.lng,nome:it.bairro||''};
  return coord(it.bairro)||achaEmTexto(it.ponto)||coord(S.perfis[it.doadorId]&&S.perfis[it.doadorId].bairro);
}
function minhaLoc(){
  if(S.gps)return S.gps;
  const b=ls.get('elo_loc');if(b){const c=coord(b);if(c)return c}
  const me=S.perfis[S.uid];return me?coord(me.bairro):null;
}
const distDe=it=>{const a=minhaLoc(),b=itemCoord(it);return a&&b?km(a,b):null};

function mergeItems(){
  const base=S.real.concat(CFG.mostrarExemplos===false?[]:EXEMPLOS).sort((a,b)=>(b.criadoEm||0)-(a.criadoEm||0));
  S.items=base.map(it=>{
    if(!it.exemplo)return it;
    const e=S.uid&&S.ex[it.id];if(!e)return it;
    return{...it,status:e.status,reservadoPor:S.uid,quando:e.quando,entregueEm:e.entregueEm,nota:e.nota,agradecimento:e.agradecimento};
  });
}

/* Fotos: guardadas no Firestore (coleção fotos) como imagem comprimida, sem precisar do Storage pago. */
function fotoSrc(it){
  const id=it.fotoId;if(!id||!/^[A-Za-z0-9_-]{1,40}$/.test(id))return null;
  const f=S.fotos[id];
  if(f===undefined){
    S.fotos[id]='…';
    S.db.doc('fotos/'+id).get().then(s=>{const d=s.exists&&s.data().dados;S.fotos[id]=typeof d==='string'&&d.startsWith('data:image/')?d:'x';render()}).catch(()=>{S.fotos[id]='x';render()});
    return null;
  }
  return f.startsWith('data:image/')?f:null;
}
const vis=(it,cls,extra='')=>{const u=fotoSrc(it);return`<span class="${cls} ilu" data-c="${esc(it.categoria)}">${u?`<img src="${u}" alt="Foto: ${esc(it.titulo)}">`:ilu(it.categoria)}${extra}</span>`};

/* ---------- Firebase ---------- */
async function iniciarFirebase(){
  if(!window.firebase||!firebase.auth||!firebase.firestore)throw new Error('sdk');
  let conf=CFG.firebase||{};
  if(!conf.apiKey){ // No Firebase Hosting a configuração do projeto vem pronta deste endereço.
    try{const r=await fetch('/__/firebase/init.json');if(r.ok)conf=await r.json()}catch(e){}
  }
  if(!conf||!conf.apiKey)throw new Error('config');
  if(!firebase.apps.length)firebase.initializeApp(conf);
  const auth=firebase.auth(),db=firebase.firestore();
  if(CFG.usarEmulador){auth.useEmulator('http://127.0.0.1:9099');db.useEmulator('127.0.0.1',8080)}
  auth.languageCode='pt-BR';
  return{auth,db};
}
async function init(){
  document.getElementById('bairros').innerHTML=Object.keys(BAIRROS).sort((a,b)=>a.localeCompare(b,'pt-BR')).map(b=>`<option value="${esc(b)}">`).join('');
  mergeItems();
  try{const f=await iniciarFirebase();S.auth=f.auth;S.db=f.db}
  catch(e){S.cfgErr=e.message==='config'?'config':'sdk';S.ready=true;render();return}
  S.ready=true;
  S.db.collection('items').onSnapshot(q=>{S.real=q.docs.map(d=>({id:d.id,...d.data()}));S.loaded=true;S.loadErr=false;mergeItems();render()},
    e=>{console.error('items',e);S.loaded=true;S.loadErr=true;render()});
  S.auth.getRedirectResult().catch(authErro);
  S.auth.onAuthStateChanged(entrouSaiu);
  render();
}
let subs=[];
function entrouSaiu(u){
  subs.forEach(f=>f());subs=[];
  if(S.chatUnsub){S.chatUnsub();S.chatUnsub=null}
  S.user=u;S.uid=u?u.uid:null;S.authReady=true;S.authBusy=false;
  S.perfis={};S.perfisLoaded=false;S.transp={};S.codReal={};S.ex={};S.lista=[];S.chat=null;S.view=null;S.modal=null;S.tab='vitrine';
  // Rascunhos são de cada pessoa: ao trocar de conta, começa do zero.
  const email=u?'':draft.email;
  Object.keys(draft).forEach(k=>delete draft[k]);
  Object.assign(draft,{cat:'Todos',sac:'recebidos',raio:'Qualquer distância',modo:'entrar',email});
  mergeItems();
  if(u){
    if(!draft.nome&&u.displayName)draft.nome=u.displayName.split(' ')[0];
    subs.push(S.db.collection('perfis').onSnapshot(q=>{S.perfis={};q.docs.forEach(d=>S.perfis[d.id]=d.data());S.perfisLoaded=true;render()},
      e=>{console.error('perfis',e);S.perfisLoaded=true;render()}));
    subs.push(S.db.collection('transportes').onSnapshot(q=>{S.transp={};q.docs.forEach(d=>S.transp[d.id]=d.data());render()},()=>{}));
    subs.push(S.db.collection('data/users/'+u.uid).onSnapshot(q=>{S.lista=[];S.ex={};q.docs.forEach(d=>{const x=d.data()||{};if(d.id==='lista')S.lista=x.pedidos||[];else if(d.id.startsWith('ex_'))S.ex[d.id.slice(3)]=x});mergeItems();render()},()=>{}));
    subs.push(S.db.collection('codigos').where('receptor','==',u.uid).onSnapshot(q=>{S.codReal={};q.docs.forEach(d=>S.codReal[d.id]=d.data().codigo);render()},()=>{}));
  }
  render();window.scrollTo(0,0);
}
const AUTH_MSG={
  'auth/invalid-email':'Esse e-mail não parece válido. Confira se digitou certo.',
  'auth/invalid-credential':'E-mail ou senha incorretos. Se esqueceu a senha, toque em “Esqueci minha senha”.',
  'auth/invalid-login-credentials':'E-mail ou senha incorretos. Se esqueceu a senha, toque em “Esqueci minha senha”.',
  'auth/wrong-password':'E-mail ou senha incorretos. Se esqueceu a senha, toque em “Esqueci minha senha”.',
  'auth/user-not-found':'Não existe conta com esse e-mail. Toque em “Criar conta” para fazer a sua.',
  'auth/email-already-in-use':'Já existe uma conta com esse e-mail. Toque em “Entrar” para acessar.',
  'auth/weak-password':'A senha precisa ter pelo menos 6 caracteres.',
  'auth/too-many-requests':'Muitas tentativas seguidas. Espere alguns minutos e tente de novo.',
  'auth/network-request-failed':'Sem conexão com a internet. Confira e tente de novo.',
  'auth/unauthorized-domain':'Este endereço não está autorizado no Firebase. Adicione-o em Authentication > Configurações > Domínios autorizados.',
  'auth/operation-not-allowed':'Esse jeito de entrar não está ativado no Firebase. Ative em Authentication > Método de login.',
  'auth/user-disabled':'Esta conta foi desativada.',
  'auth/account-exists-with-different-credential':'Esse e-mail já tem conta com outro jeito de entrar. Use o mesmo jeito da primeira vez.'
};
function authErro(e){
  const c=e&&e.code;S.authBusy=false;
  if(c==='auth/popup-closed-by-user'||c==='auth/cancelled-popup-request'){render();return}
  if(!AUTH_MSG[c])console.error('auth',e);
  draft.authErr=AUTH_MSG[c]||'Não foi possível entrar. Tente de novo.';render();
}
async function entrarGoogle(){
  if(S.authBusy)return;
  const p=new firebase.auth.GoogleAuthProvider();p.setCustomParameters({prompt:'select_account'});
  S.authBusy=true;draft.authErr='';render();
  try{await S.auth.signInWithPopup(p)}
  catch(e){
    if(['auth/popup-blocked','auth/operation-not-supported-in-this-environment','auth/web-storage-unsupported'].includes(e.code)){
      try{await S.auth.signInWithRedirect(p);return}catch(e2){return authErro(e2)}
    }
    authErro(e);
  }
}
async function entrarEmail(){
  if(S.authBusy)return;
  const email=(draft.email||'').trim(),senha=draft.senha||'',criar=draft.modo==='criar';
  if(!email||!senha){draft.authErr='Preencha o e-mail e a senha.';return render()}
  if(criar&&senha.length<6){draft.authErr='A senha precisa ter pelo menos 6 caracteres.';return render()}
  S.authBusy=true;draft.authErr='';render();
  try{criar?await S.auth.createUserWithEmailAndPassword(email,senha):await S.auth.signInWithEmailAndPassword(email,senha)}
  catch(e){authErro(e)}
}
async function esqueci(){
  const email=(draft.email||'').trim();
  if(!email){draft.authErr='Digite seu e-mail acima e toque de novo em “Esqueci minha senha”.';return render()}
  try{await S.auth.sendPasswordResetEmail(email);draft.authErr='';render();toast('Se existir conta com '+email+', chega um e-mail com o link para criar uma nova senha.')}
  catch(e){authErro(e)}
}

/* ---------- navegação e gravação ---------- */
function go(tab,view){
  if(S.chatUnsub){S.chatUnsub();S.chatUnsub=null}S.chat=null;
  if(tab)S.tab=tab;S.view=view||null;S.modal=null;
  ['confCancel','confRem','cod','codErr'].forEach(k=>delete draft[k]);
  const it=view&&item(view.id);
  if(view&&view.n==='reserva'&&it&&!it.exemplo)S.chatUnsub=S.db.doc('chats/'+view.id).onSnapshot(s=>{S.chat=s.exists?s.data():{msgs:[]};render()},()=>{S.chat={msgs:[],erro:true};render()});
  render();window.scrollTo(0,0);
}
function msgErro(e){
  const c=e&&e.code;
  return c==='ocupado'?'Este item acabou de ser reservado por outra pessoa.'
    :c==='permission-denied'?'O app não permitiu essa ação. Atualize a página e tente de novo.'
    :c==='unavailable'?'Sem conexão. Tente de novo quando a internet voltar.'
    :c==='resource-exhausted'?'O app atingiu o limite gratuito de hoje. Tente de novo amanhã.'
    :'Não foi possível salvar. Tente de novo.';
}
async function w(fn){
  if(S.busy)return false;
  if(!S.db||!S.uid){toast('Entre na sua conta para usar esta função.');return false}
  S.busy=true;render();
  try{await fn();return true}
  catch(e){console.error(e);toast(msgErro(e));return false}
  finally{S.busy=false;render()}
}

/* ---------- instalar no celular ---------- */
const standalone=()=>matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
const ehIOS=()=>/iphone|ipad|ipod/i.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();S.instalar=e;render()});
window.addEventListener('appinstalled',()=>{S.instalar=null;render()});
function vInstalar(){
  if(standalone()||ls.get('elo_inst_x')==='1')return'';
  if(S.instalar)return`<div class="card inst"><div><h3>Instale o Elo Solidário</h3><span class="muted">Abre direto da tela inicial, como um app.</span></div><button class="btn" data-act="instalar">${svg(UI.down,18)}Instalar</button><button class="x" data-act="instX" aria-label="Fechar">${svg(UI.x,18)}</button></div>`;
  if(ehIOS())return`<div class="card inst"><div><h3>Instale no iPhone</h3><span class="muted">No Safari, toque em Compartilhar e depois em “Adicionar à Tela de Início”.</span></div><button class="x" data-act="instX" aria-label="Fechar">${svg(UI.x,18)}</button></div>`;
  return'';
}

/* ---------- telas ---------- */
const chips=(k,opts,cls='')=>`<div class="chips ${cls}">${opts.map(o=>`<button class="chip ${draft[k]===o?'on':''}" data-act="set" data-k="${k}" data-v="${esc(o)}">${esc(o)}</button>`).join('')}</div>`;
const inp=(id,ph,extra='')=>`<input id="${id}" data-d placeholder="${esc(ph)}" value="${esc(draft[id]||'')}" maxlength="80" ${extra}>`;
const head=(t,sub='')=>`<div class="bar"><button class="back" data-act="voltar" aria-label="Voltar">${svg(UI.back,20)}</button><div><h2>${esc(t)}</h2>${sub?`<p class="muted">${esc(sub)}</p>`:''}</div></div>`;
const carregando=()=>'<p class="muted">Carregando o Elo Solidário…</p>';
function pill(it){
  if(it.status==='entregue')return`<span class="pill">Entregue ${esc(dia(it.entregueEm))}</span>`;
  if(it.status==='reservado')return`<span class="pill res">Reservado</span>`;
  if(it.doadorId===S.uid)return`<span class="pill meu">Seu item na vitrine</span>`;
  return`<span class="pill">Disponível</span>`;
}
const sk=it=>esc((it.titulo+' '+it.categoria+' '+(it.descricao||'')+' '+(it.ponto||'')+' '+(it.bairro||'')).toLowerCase());
const distTxt=it=>{const d=distDe(it),c=itemCoord(it);return d!=null?`<span class="dist">${esc(fmtKm(d))}${c&&c.nome?' · '+esc(c.nome):''}</span>`:''};
const cardG=it=>`<button class="card item g" data-act="abrir" data-id="${esc(it.id)}" data-s="${sk(it)}">${vis(it,'gimg',it.exemplo?'<span class="ex">Exemplo</span>':'')}<span class="ibody"><strong>${esc(it.titulo)}</strong><span class="muted">${esc(it.estado)}${it.tamanho?' · Tam. '+esc(it.tamanho):''}</span>${distTxt(it)}${pill(it)}</span></button>`;
const card=it=>`<button class="card item" data-act="abrir" data-id="${esc(it.id)}" data-s="${sk(it)}">${vis(it,'thumb')}<span class="ibody"><strong>${esc(it.titulo)}</strong><span class="muted">${esc(it.estado)} · ${esc(it.ponto)}</span>${distTxt(it)}${pill(it)}</span></button>`;

function vConfig(){
  const sdk=S.cfgErr==='sdk';
  return`<div class="brand"><div class="row">${LOGO.replace('class="logo"','')}Elo Solidário</div>
  <p>${sdk?'Não foi possível carregar o app. Confira sua internet e recarregue a página.':'Falta ligar o app ao seu projeto do Firebase. Publique pelo Firebase Hosting (passo 6 do README) ou preencha o arquivo <code>config.js</code>.'}</p></div>`;
}
function vLogin(){
  const disp=S.real.filter(i=>i.status==='disponivel').length,ent=S.real.filter(i=>i.status==='entregue').length,criar=draft.modo==='criar',b=S.authBusy?'disabled':'';
  return`<div class="login">
  <div class="lhero">${LOGO.replace('width="38" height="24"','width="64" height="40"')}<h1>Elo Solidário</h1><p>Doe o que sobra perto de casa e receba o que precisa, sem custo.</p></div>
  <div class="stats"><div><b>${S.loaded&&!S.loadErr?disp:'–'}</b><span>${disp===1?'item disponível':'itens disponíveis'} agora</span></div><div><b>${S.loaded&&!S.loadErr?ent:'–'}</b><span>${ent===1?'doação concluída':'doações concluídas'}</span></div></div>
  <ol class="how"><li><span>Publique o que quer doar ou ache algo perto de você.</span></li><li><span>Reserve e combine a retirada pela conversa do app.</span></li><li><span>Confirme a entrega com um código de 4 números.</span></li></ol>
  <div class="card auth">
    <h2>${criar?'Criar sua conta':'Entrar'}</h2>
    <button class="btn plain" data-act="google" ${b}>${svg(UI.user,20)}Continuar com Google</button>
    <div class="ou">ou com e-mail</div>
    <div class="seg"><button class="${criar?'':'on'}" data-act="set" data-k="modo" data-v="entrar">Já tenho conta</button><button class="${criar?'on':''}" data-act="set" data-k="modo" data-v="criar">Criar conta</button></div>
    <form id="fauth" novalidate>
      <label>E-mail<input id="email" data-d type="email" inputmode="email" autocomplete="email" autocapitalize="off" placeholder="voce@email.com" value="${esc(draft.email||'')}"></label>
      <label>Senha<input id="senha" data-d type="password" autocomplete="${criar?'new-password':'current-password'}" placeholder="${criar?'Pelo menos 6 caracteres':'Sua senha'}" value="${esc(draft.senha||'')}"></label>
      ${draft.authErr?`<p class="err" role="alert">${esc(draft.authErr)}</p>`:''}
      <button class="btn" type="submit" ${b}>${S.authBusy?'Entrando…':criar?'Criar conta':'Entrar'}</button>
    </form>
    ${criar?'':'<button class="link" data-act="esqueci">Esqueci minha senha</button>'}
  </div>
  ${vInstalar()}
  </div>`;
}
function vLocal(){
  const l=minhaLoc();
  if(draft.pickLoc||!l)return`<div class="card"><h3>${l?'Mudar sua localização':'Onde você está?'}</h3><p class="muted">Escolha um bairro para ver os itens mais próximos. Ninguém vê sua localização.</p>
    <input id="locb" data-d list="bairros" placeholder="Digite seu bairro" value="${esc(draft.locb||'')}" aria-label="Seu bairro">
    <button class="btn" data-act="locSalvar">Usar este bairro</button>
    <button class="btn ghost" data-act="gps">Usar minha localização atual</button>
    ${l?`<button class="link" data-act="set" data-k="pickLoc" data-v="">Cancelar</button>`:''}</div>`;
  return`<div class="loc">${svg(UI.pin,18)}<span>Perto de <strong>${esc(l.nome)}</strong></span><button class="link" style="padding:0" data-act="set" data-k="pickLoc" data-v="1">Mudar</button></div>
  ${chips('raio',['Qualquer distância','Até 2 km','Até 5 km','Até 10 km'],'scroll')}`;
}
function vCadastro(){
  if(!draft.papel)draft.papel='Preciso receber';
  return`<div class="brand"><div class="row">${LOGO.replace('class="logo"','')}Elo Solidário</div><p>Falta pouco. Conte como quer aparecer para quem usa o app.</p></div>
  <h1>Seu perfil</h1>
  <label>Primeiro nome${inp('nome','Ex.: Rosângela','autocomplete="given-name" maxlength="40"')}</label>
  <label>Seu bairro${inp('bairro','Ex.: Vila Mariana','list="bairros" maxlength="60"')}</label>
  <p class="muted">Escolha da lista para o app mostrar os itens mais perto de você.</p>
  <div class="field"><span>Como você quer usar?</span>${['Quero doar','Preciso receber','Os dois'].map(o=>`<button class="opt ${draft.papel===o?'on':''}" data-act="set" data-k="papel" data-v="${o}"><i></i>${o}</button>`).join('')}</div>
  <p class="muted">Seu nome e bairro ficam visíveis para quem usa o app. Seu e-mail não aparece para ninguém.</p>
  <button class="btn" data-act="cadastrar" ${S.busy?'disabled':''}>Salvar e ir para a vitrine</button>
  <button class="link" data-act="sair">Sair e usar outra conta</button>`;
}
function vVitrine(){
  const me=S.perfis[S.uid]||{};
  const lim={'Até 2 km':2,'Até 5 km':5,'Até 10 km':10}[draft.raio]||Infinity;
  const todos=S.items.filter(i=>i.status==='disponivel'&&(draft.cat==='Todos'||i.categoria===draft.cat)).map(i=>({i,d:distDe(i)}));
  const fora=todos.filter(o=>lim!==Infinity&&(o.d==null||o.d>lim)).length;
  const disp=todos.filter(o=>lim===Infinity||(o.d!=null&&o.d<=lim)).sort((a,b)=>(a.d==null)-(b.d==null)||(a.d||0)-(b.d||0)||(b.i.criadoEm||0)-(a.i.criadoEm||0)).map(o=>o.i);
  return`<header class="top"><div><p class="eyebrow">${esc(me.bairro||'Vitrine')}</p><h1>Olá, ${esc(me.nome||'')}</h1></div><div class="topr">${LOGO}<button class="sair" data-act="sair">Sair</button></div></header>
  ${vInstalar()}
  <input id="busca" type="search" placeholder="Buscar roupa, alimento, móvel…" value="${esc(draft.busca||'')}" aria-label="Buscar na vitrine">
  <div class="cta2"><button class="cta wine" data-act="tab" data-v="doar"><strong>Quero doar</strong><span>Publique um item em 1 minuto</span></button><button class="cta" data-act="tab" data-v="lista"><strong>Do que preciso</strong><span>Sua lista é privada</span></button></div>
  ${chips('cat',['Todos',...CATS],'scroll')}
  <h2>Perto de você</h2>
  ${vLocal()}
  ${S.loadErr?'<p class="note">Não foi possível carregar os itens publicados. Confira sua internet e recarregue a página.</p>':''}
  ${disp.some(i=>i.exemplo)?'<p class="muted">Itens com a etiqueta Exemplo servem para você testar a reserva e o código de entrega. A reserva de um exemplo fica só com você.</p>':''}
  <div id="vit">${!S.loaded?'<p class="muted">Carregando itens…</p>':disp.length?disp.map(cardG).join('')+'<p class="empty" id="nada" hidden>Nenhum item combina com a busca.</p>':`<p class="empty">${fora?`Nenhum item nesse raio. Há ${fora} ${fora===1?'item':'itens'} mais longe.`:draft.cat==='Todos'?'A vitrine ainda está vazia. Toque em “Quero doar” para publicar o primeiro item.':'Nenhum item nesta categoria por enquanto.'}</p>`}</div>
  ${disp.length&&fora?`<button class="link" data-act="set" data-k="raio" data-v="Qualquer distância">Ver também ${fora} ${fora===1?'item mais longe':'itens mais longe'}</button>`:''}`;
}
function vDoar(){
  const hs=draft.retirada||[];
  if(draft.d_bairro==null){const me=S.perfis[S.uid],c=me&&coord(me.bairro);draft.d_bairro=c?c.nome:''}
  const f=draft.foto&&S.fotos[draft.foto.id];
  return`<h1>Quero doar</h1><p class="muted">Descreva o item. Ele aparece na vitrine assim que você publicar.</p>
  <div class="field"><span>Foto do item (opcional)</span>${f&&f.startsWith('data:image/')?`<div class="fprev"><img src="${f}" alt="Foto do item que você vai doar"><button class="link" data-act="fotoRem">Tirar a foto</button></div>`:`<label class="fbtn">${svg(UI.cam,22)}${draft.fotoUp?'Enviando foto…':'Adicionar foto'}<input type="file" id="foto" accept="image/*" hidden ${draft.fotoUp?'disabled':''}></label>`}</div>
  <label>O que você vai doar?${inp('d_titulo','Ex.: Sacola de roupa infantil, 6 anos')}</label>
  <div class="field"><span>Categoria</span>${chips('d_cat',CATS)}</div>
  <div class="field"><span>Estado de conservação</span>${chips('d_est',ESTADOS)}</div>
  <label>Conte um pouco sobre o item<textarea id="d_desc" data-d maxlength="400" placeholder="Ex.: Camisetas, bermudas e dois agasalhos. Tudo lavado e sem furos.">${esc(draft.d_desc||'')}</textarea></label>
  <label>Tamanho (se tiver)${inp('d_tam','Ex.: 6 anos, M, 38','maxlength="30"')}</label>
  <label>Bairro da retirada${inp('d_bairro','Ex.: Vila Mariana','list="bairros" maxlength="60"')}</label>
  <label>Ponto de retirada${inp('d_ponto','Ex.: Metrô Vila Mariana, portaria do prédio')}</label>
  <div class="field"><span>Quando a pessoa pode retirar?</span><div class="chips">${HORARIOS.map(h=>`<button class="chip ${hs.includes(h)?'on':''}" data-act="tog" data-v="${h}">${h}</button>`).join('')}</div></div>
  <p class="muted">Combine a retirada em local público ou na portaria. Não publique seu endereço completo.</p>
  <button class="btn" data-act="publicar" ${S.busy||draft.fotoUp?'disabled':''}>Publicar na vitrine</button>`;
}
function vItem(it){
  const meu=it.doadorId===S.uid,hs=it.retirada&&it.retirada.length?it.retirada:['A combinar'];
  if(!hs.includes(draft.quando))draft.quando=hs[0];
  return`${head('Etiqueta do item')}
  ${vis(it,'hero',it.exemplo?'<span class="ex">Exemplo</span>':'')}
  <h1>${esc(it.titulo)}</h1>
  ${it.exemplo?'<p class="note blue">Este é um item de exemplo. Reserve para testar o app: você recebe o código de retirada e depois confirma a entrega como se fosse o doador.</p>':''}
  <div class="tags"><span class="tag">${esc(it.categoria)}</span><span class="tag">${esc(it.estado)}</span>${it.tamanho?`<span class="tag">Tam. ${esc(it.tamanho)}</span>`:''}</div>
  ${it.descricao?`<p>${esc(it.descricao)}</p>`:''}
  <div class="card"><h3>Retirada</h3><p>${esc(it.ponto)}</p>${distTxt(it)}<p class="muted">Doado por ${esc(nome(it.doadorId))} · publicado em ${esc(dia(it.criadoEm))}</p></div>
  ${meu?`<p class="note blue">Este item é seu e está na vitrine. Você recebe a reserva aqui e na aba Sacola.</p>
    ${draft.confRem?`<button class="btn" data-act="remover" data-id="${esc(it.id)}">Confirmar: tirar da vitrine</button><button class="link" data-act="set" data-k="confRem" data-v="">Manter na vitrine</button>`:`<button class="btn ghost" data-act="set" data-k="confRem" data-v="1">Tirar da vitrine</button>`}`
  :`<div class="field"><span>Quando você pode retirar?</span>${hs.map(h=>`<button class="opt ${draft.quando===h?'on':''}" data-act="set" data-k="quando" data-v="${esc(h)}"><i></i>${esc(h)}</button>`).join('')}</div>
    <button class="btn" data-act="reservar" data-id="${esc(it.id)}" ${S.busy?'disabled':''}>Tenho interesse: reservar</button>`}`;
}
function vReserva(it){
  const doador=it.doadorId===S.uid,rec=it.reservadoPor===S.uid,tr=S.transp[it.id];
  const titulo=doador?'Reserva do seu item':rec?'Sua reserva':'Transporte voluntário';
  const sub=doador?'Com '+nome(it.reservadoPor):rec?'Doado por '+nome(it.doadorId):'De '+nome(it.doadorId)+' para '+nome(it.reservadoPor);
  let h=head(titulo,sub);
  h+=`<div class="card item">${vis(it,'thumb')}<span class="ibody"><strong>${esc(it.titulo)}</strong><span class="muted">${esc(it.estado)}${it.tamanho?' · Tam. '+esc(it.tamanho):''}</span>${pill(it)}</span></div>`;
  if(it.status==='entregue'){
    h+=`<div class="card done"><span class="check">${svg(UI.check,34)}</span><h1>Doação concluída</h1><p class="muted">Entrega confirmada em ${esc(dia(it.entregueEm))}</p></div>`;
    if(it.nota)h+=`<div class="card"><h3>Avaliação de ${esc(nome(it.reservadoPor))}</h3><div class="stars">${[1,2,3,4,5].map(n=>`<button class="${n<=it.nota?'on':''}" disabled aria-label="${n} de 5">${svg(UI.star,30,'currentColor')}</button>`).join('')}</div>${it.agradecimento?`<p>“${esc(it.agradecimento)}”</p>`:''}</div>`;
    else if(rec)h+=`<div class="card"><h3>Como foi a retirada?</h3><div class="stars">${[1,2,3,4,5].map(n=>`<button class="${n<=(draft.nota||0)?'on':''}" data-act="set" data-k="nota" data-v="${n}" aria-label="${n} estrelas">${svg(UI.star,34,'currentColor')}</button>`).join('')}</div><label>Mensagem de agradecimento (opcional)<textarea id="agr" data-d maxlength="280" placeholder="Ex.: As roupas serviram direitinho. Muito obrigada!">${esc(draft.agr||'')}</textarea></label><button class="btn" data-act="avaliar" data-id="${esc(it.id)}">Enviar avaliação</button></div>`;
    else h+=`<p class="muted">A avaliação de quem recebeu aparece aqui.</p>`;
    if(it.exemplo)h+=`<button class="btn" data-act="exReset" data-id="${esc(it.id)}">Testar de novo do começo</button>`;
    return h+`<button class="btn ghost" data-act="tab" data-v="sacola">Ver meu histórico</button>`;
  }
  h+=`<div class="card"><h3>Retirada</h3><p>${esc(it.ponto)}</p><p class="muted">${esc(it.quando||'A combinar')}</p></div>`;
  if(rec)h+=`<div class="code"><span class="muted">Seu código de retirada</span><b>${esc(codigoDe(it)||'····')}</b><span class="muted">Diga este código a ${esc(nome(it.doadorId))} só quando estiver com o item em mãos.</span></div>`;
  if(doador)h+=`<button class="btn" data-act="ver" data-n="codigo" data-id="${esc(it.id)}">Confirmar entrega com o código</button>`;
  if(it.exemplo&&rec)h+=`<p class="note ok">Neste exemplo você faz os dois papéis. Na vida real, você fala o código para o doador quando pegar o item, e ele digita no app dele para concluir a doação.</p><button class="btn" data-act="ver" data-n="codigo" data-id="${esc(it.id)}">Testar: confirmar entrega como doador</button>`;
  if(!it.exemplo){
    if(tr)h+=`<p class="note blue">${svg(UI.truck,18)} ${tr.status==='aceito'?esc(nome(tr.voluntario))+' vai ajudar com o transporte ('+esc(tr.dia)+').':'Pedido de transporte aberto para voluntários ('+esc(tr.dia)+').'} ${rec?`<button class="link" data-act="transpCancelar" data-id="${esc(it.id)}">Cancelar pedido</button>`:''}</p>`;
    else if(rec)h+=`<button class="btn ghost" data-act="ver" data-n="transp" data-id="${esc(it.id)}">Preciso de ajuda com transporte</button>`;
  }
  const ch=it.exemplo?{msgs:(S.ex[it.id]||{}).msgs||[]}:S.chat,msgs=(ch&&ch.msgs)||[];
  h+=`<div class="card"><h3>Conversa</h3><div class="chat" id="chat">${ch?(ch.erro?'<p class="muted">Não foi possível abrir a conversa.</p>':msgs.length?msgs.map(m=>`<div class="msg ${m.de===S.uid?'eu':''}"><small>${esc(m.de===S.uid?'Você':nome(m.de))} · ${esc(hora(m.em))}</small>${esc(m.t)}</div>`).join(''):'<p class="muted">Combinem aqui o horário e o ponto exato.</p>'):'<p class="muted">Carregando conversa…</p>'}</div>
    <div class="send"><input id="msg" data-d maxlength="300" placeholder="Escreva uma mensagem" value="${esc(draft.msg||'')}" aria-label="Mensagem"><button data-act="enviar" data-id="${esc(it.id)}" aria-label="Enviar">${svg(UI.send,20)}</button></div></div>`;
  if(doador||rec)h+=draft.confCancel?`<button class="btn" data-act="cancelar" data-id="${esc(it.id)}">Confirmar: cancelar reserva</button><button class="link" data-act="set" data-k="confCancel" data-v="">Manter reserva</button>`:`<button class="link" data-act="set" data-k="confCancel" data-v="1">Cancelar reserva</button>`;
  return h;
}
function vCodigo(it){
  const c=draft.cod||'';
  return`${head('Comprovante de entrega',it.titulo)}
  <p>Peça o código de 4 números para ${esc(nome(it.reservadoPor))} e digite aqui para concluir a doação.</p>
  <div class="boxes ${draft.codErr?'err':''}">${[0,1,2,3].map(i=>`<span>${esc(c[i]||'')}</span>`).join('')}</div>
  ${draft.codErr?'<p class="note" role="alert">Código incorreto. Confira com quem está recebendo e tente de novo.</p>':''}
  <div class="pad">${[1,2,3,4,5,6,7,8,9].map(n=>`<button data-act="tecla" data-v="${n}">${n}</button>`).join('')}<button data-act="tecla" data-v="x" aria-label="Apagar">⌫</button><button data-act="tecla" data-v="0">0</button><button class="ok" data-act="confirmar" data-id="${esc(it.id)}" ${c.length<4||S.busy?'disabled':''}>OK</button></div>`;
}
function vTransp(it){
  if(!draft.dia)draft.dia=DIAS[0];
  return`${head('Ajuda com transporte',it.titulo)}
  <div class="note blue">${svg(UI.truck,26)}<p>Voluntários com carro podem buscar o item em “${esc(it.ponto)}” e levar até você. Eles veem o pedido e decidem se podem ajudar.</p></div>
  <div class="field"><span>Melhor dia para a entrega</span>${chips('dia',DIAS)}</div>
  <button class="btn blue" data-act="transpPedir" data-id="${esc(it.id)}" ${S.busy?'disabled':''}>Pedir ajuda a voluntários</button>`;
}
function vLista(){
  if(!draft.l_cat)draft.l_cat=CATS[0];
  return`<h1>Minha lista</h1><p class="note dark">Seu pedido é privado. Só você vê esta lista; nenhum doador sabe o que você pediu.</p>
  <h2>${S.lista.length} ${S.lista.length===1?'pedido ativo':'pedidos ativos'}</h2>
  <div class="list">${S.lista.length?S.lista.map(p=>{const m=S.items.filter(i=>i.status==='disponivel'&&i.categoria===p.cat&&i.doadorId!==S.uid);return`<div class="card"><div class="rowb"><div><h3>${esc(p.cat)}</h3>${p.det?`<p class="muted">${esc(p.det)}</p>`:''}</div><button class="x" data-act="listaRem" data-id="${esc(p.id)}" aria-label="Remover pedido">${svg(UI.trash,20)}</button></div>${m.length?`<button class="link" style="align-self:flex-start" data-act="verCat" data-v="${esc(p.cat)}">${m.length} ${m.length===1?'item combina':'itens combinam'} na vitrine</button>`:'<p class="muted">Sem combinação por enquanto.</p>'}</div>`}).join(''):'<p class="empty">Adicione abaixo o que você está precisando. O app avisa aqui quando um item da vitrine combinar.</p>'}</div>
  <div class="card"><h3>Do que você precisa?</h3>${chips('l_cat',CATS)}${inp('l_det','Detalhe (ex.: roupa infantil, 6 anos)')}<button class="btn" data-act="listaAdd" ${S.busy?'disabled':''}>Adicionar à lista</button></div>`;
}
function vSacola(){
  const t=draft.sac,rec=S.items.filter(i=>i.reservadoPor===S.uid),doa=S.items.filter(i=>i.doadorId===S.uid);
  const trs=Object.entries(S.transp).map(([id,x])=>({id,x,it:item(id)})).filter(o=>o.it&&((o.x.status==='aberto'&&o.x.pedidoPor!==S.uid)||o.x.voluntario===S.uid));
  let body;
  if(t==='recebidos')body=rec.length?rec.map(card).join(''):'<p class="empty">Os itens que você reservar ou receber aparecem aqui.</p>';
  else if(t==='doados')body=doa.length?doa.map(card).join(''):'<p class="empty">Os itens que você publicar aparecem aqui, com o andamento de cada um.</p>';
  else body=trs.length?trs.map(o=>`<div class="card"><h3>${esc(o.it.titulo)}</h3><p class="muted">Buscar em ${esc(o.it.ponto)} · ${esc(o.x.dia)} · pedido de ${esc(nome(o.x.pedidoPor))}</p>${o.x.voluntario===S.uid?`<p class="note ok">Você se ofereceu para levar este item.</p><button class="btn ghost" data-act="ver" data-n="reserva" data-id="${esc(o.id)}">Abrir conversa</button><button class="link" data-act="transpDesistir" data-id="${esc(o.id)}">Não posso mais</button>`:`<button class="btn blue" data-act="transpAceitar" data-id="${esc(o.id)}">Posso levar</button>`}</div>`).join(''):'<p class="empty">Nenhum pedido de transporte aberto. Quando alguém precisar de carona para um item, aparece aqui.</p>';
  return`<h1>Sacola e histórico</h1><div class="seg">${[['recebidos','Recebidos'],['doados','Doados'],['transporte','Transporte']].map(([k,l])=>`<button class="${t===k?'on':''}" data-act="set" data-k="sac" data-v="${k}">${l}</button>`).join('')}</div><div class="list">${body}</div>`;
}
function html(){
  if(!S.ready)return carregando();
  if(S.cfgErr)return vConfig();
  if(!S.authReady)return carregando();
  if(!S.uid)return vLogin();
  if(!S.perfisLoaded)return carregando();
  if(!S.perfis[S.uid])return vCadastro();
  let h;
  if(S.view){
    const it=item(S.view.id);
    if(!it)h=head('Item indisponível')+'<p class="empty">Este item não está mais na vitrine.</p>';
    else if(S.view.n==='item')h=vItem(it);
    else if(S.view.n==='codigo')h=vCodigo(it);
    else if(S.view.n==='transp')h=vTransp(it);
    else h=(it.status==='disponivel')?vItem(it):vReserva(it);
  }else h={vitrine:vVitrine,doar:vDoar,lista:vLista,sacola:vSacola}[S.tab]();
  if(!S.view)h+=`<nav><div>${[['vitrine','Vitrine',UI.home],['doar','Doar',UI.plus],['lista','Minha lista',UI.heart],['sacola','Sacola',UI.bag]].map(([k,l,i])=>`<button class="${S.tab===k?'on':''}" data-act="tab" data-v="${k}">${svg(i,22)}${l}</button>`).join('')}</div></nav>`;
  if(S.modal)h+=`<div class="modal"><div class="sheet"><span class="check">${svg(UI.check,34)}</span><h1>Está na vitrine!</h1><p class="muted">Você recebe a reserva na aba Sacola quando alguém se interessar pelo item.</p><button class="btn" data-act="ver" data-n="item" data-id="${esc(S.modal)}">Ver meu item</button><button class="btn ghost" data-act="fecharModal">Doar outro item</button></div></div>`;
  return h;
}
function filtra(){
  const q=(draft.busca||'').trim().toLowerCase(),cs=[...document.querySelectorAll('#vit .item')];let n=0;
  cs.forEach(c=>{const ok=!q||c.dataset.s.includes(q);c.hidden=!ok;if(ok)n++});
  const e=document.getElementById('nada');if(e)e.hidden=n>0||!cs.length;
}
function render(){
  if(S.composing)return;
  const a=document.activeElement,fid=a&&a.id,ss=a&&a.selectionStart,se=a&&a.selectionEnd;
  app.innerHTML=html();
  if(fid){const n=document.getElementById(fid);if(n&&n.focus){n.focus({preventScroll:true});try{n.setSelectionRange(ss,se)}catch(e){}}}
  filtra();const c=document.getElementById('chat');if(c)c.scrollTop=c.scrollHeight;
}

/* ---------- fotos ---------- */
async function reduz(f){
  const url=URL.createObjectURL(f);
  try{
    const img=new Image();img.src=url;await img.decode();
    for(const [lado,q] of [[1000,.75],[800,.65],[640,.55]]){
      const k=Math.min(1,lado/Math.max(img.naturalWidth,img.naturalHeight)),c=document.createElement('canvas');
      c.width=Math.round(img.naturalWidth*k);c.height=Math.round(img.naturalHeight*k);
      c.getContext('2d').drawImage(img,0,0,c.width,c.height);
      const d=c.toDataURL('image/jpeg',q);
      if(d.length<700000)return d;
    }
    return null;
  }finally{URL.revokeObjectURL(url)}
}

/* ---------- ações ---------- */
const A={
  google:entrarGoogle,
  esqueci,
  sair:async()=>{S.gps=null;ls.set('elo_loc','');try{await S.auth.signOut()}catch(e){toast('Não foi possível sair. Tente de novo.')}},
  instalar:async()=>{const p=S.instalar;if(!p)return;S.instalar=null;try{p.prompt();await p.userChoice}catch(e){}render()},
  instX:()=>{ls.set('elo_inst_x','1');render()},
  tab:b=>go(b.dataset.v),
  voltar:()=>{const v=S.view;if(v&&(v.n==='codigo'||v.n==='transp'))go(null,{n:'reserva',id:v.id});else go()},
  set:b=>{draft[b.dataset.k]=b.dataset.k==='nota'?+b.dataset.v:b.dataset.v;if(b.dataset.k==='modo')draft.authErr='';render()},
  tog:b=>{const a=draft.retirada||[],v=b.dataset.v;draft.retirada=a.includes(v)?a.filter(x=>x!==v):a.concat(v);render()},
  abrir:b=>{const it=item(b.dataset.id);if(!it)return;const tr=S.transp[it.id];const p=it.doadorId===S.uid||it.reservadoPor===S.uid||(tr&&tr.voluntario===S.uid);go(null,{n:it.status!=='disponivel'&&p?'reserva':'item',id:it.id})},
  ver:b=>go(null,{n:b.dataset.n,id:b.dataset.id}),
  verCat:b=>{draft.cat=b.dataset.v;go('vitrine')},
  fecharModal:()=>{S.modal=null;render();window.scrollTo(0,0)},
  locSalvar:()=>{const c=coord(draft.locb);if(!c)return toast('Escolha um bairro da lista.');ls.set('elo_loc',c.nome);S.gps=null;draft.pickLoc='';draft.locb='';render()},
  gps:()=>{
    if(!navigator.geolocation)return toast('Seu navegador não libera a localização. Escolha o bairro.');
    toast('Buscando sua localização…');
    navigator.geolocation.getCurrentPosition(p=>{S.gps={lat:p.coords.latitude,lng:p.coords.longitude,nome:'sua localização atual'};draft.pickLoc='';document.getElementById('toast').hidden=true;render()},
      ()=>toast('Não deu para pegar sua localização. Libere a localização para este site ou escolha o bairro na lista.'),{timeout:10000,maximumAge:300000});
  },
  cadastrar:()=>{
    const n=(draft.nome||'').trim().slice(0,40),bc=coord(draft.bairro),bairro=bc?bc.nome:(draft.bairro||'').trim().slice(0,60);
    if(!n||!bairro)return toast('Preencha seu nome e seu bairro.');
    w(()=>S.db.doc('perfis/'+S.uid).set({nome:n,bairro,papel:draft.papel,criadoEm:Date.now()}));
  },
  publicar:async()=>{
    const t=(draft.d_titulo||'').trim(),p=(draft.d_ponto||'').trim();
    if(!t)return toast('Diga o que você vai doar.');if(!draft.d_cat)return toast('Escolha uma categoria.');if(!draft.d_est)return toast('Escolha o estado de conservação.');if(!p)return toast('Informe o ponto de retirada.');
    const bc=coord(draft.d_bairro),bairro=bc?bc.nome:(draft.d_bairro||'').trim().slice(0,60),geo=bc?{lat:bc.lat,lng:bc.lng}:{};
    let id;
    const ok=await w(async()=>{
      const ref=S.db.collection('items').doc();id=ref.id;
      await ref.set({titulo:t.slice(0,80),categoria:draft.d_cat,estado:draft.d_est,descricao:(draft.d_desc||'').trim().slice(0,400),tamanho:(draft.d_tam||'').trim().slice(0,30),ponto:p.slice(0,80),bairro,...geo,...(draft.foto?{fotoId:draft.foto.id}:{}),retirada:draft.retirada||[],doadorId:S.uid,status:'disponivel',criadoEm:Date.now()});
    });
    if(ok){['d_titulo','d_cat','d_est','d_desc','d_tam','retirada','d_bairro','d_ponto','foto'].forEach(k=>delete draft[k]);S.modal=id;render()}
  },
  remover:async b=>{
    const id=b.dataset.id,it=item(id);
    if(await w(()=>S.db.doc('items/'+id).delete())){
      if(it&&it.fotoId)S.db.doc('fotos/'+it.fotoId).delete().catch(()=>{});
      toast('Item retirado da vitrine.');go('sacola');
    }
  },
  fotoRem:()=>{const f=draft.foto;delete draft.foto;render();if(f)S.db.doc('fotos/'+f.id).delete().catch(()=>{})},
  exReset:async b=>{const id=b.dataset.id;if(await w(()=>exRef(id).delete())){delete draft.nota;delete draft.agr;go(null,{n:'item',id})}},
  reservar:async b=>{
    const id=b.dataset.id,quando=draft.quando,it=item(id);if(!it)return;
    const cod=String(Math.floor(1000+Math.random()*9000)),agora=Date.now();
    if(it.exemplo){
      if(await w(()=>exRef(id).set({status:'reservado',quando,codigo:cod,reservadoEm:agora,msgs:[{de:'exemplo',t:'Oi! Separei o item para você. Quando a gente se encontrar, me fala o seu código de retirada.',em:agora}]})))go(null,{n:'reserva',id});
      return;
    }
    const ok=await w(()=>S.db.runTransaction(async tx=>{
      const ref=S.db.doc('items/'+id),s=await tx.get(ref);
      if(!s.exists||s.data().status!=='disponivel')throw{code:'ocupado'};
      tx.update(ref,{status:'reservado',reservadoPor:S.uid,quando,reservadoEm:agora});
      tx.set(S.db.doc('codigos/'+id),{codigo:cod,receptor:S.uid,doador:s.data().doadorId});
    }));
    if(ok){S.codReal[id]=cod;go(null,{n:'reserva',id})}
  },
  cancelar:async b=>{
    const id=b.dataset.id,it=item(id);if(!it)return;
    if(it.exemplo){if(await w(()=>exRef(id).delete())){toast('Reserva cancelada. O exemplo voltou para a vitrine.');go('vitrine')}return}
    const ok=await w(async()=>{
      await S.db.doc('chats/'+id).delete().catch(()=>{});
      if(S.transp[id])await S.db.doc('transportes/'+id).delete().catch(()=>{});
      await S.db.doc('codigos/'+id).delete().catch(()=>{});
      const del=FV().delete();
      await S.db.doc('items/'+id).update({status:'disponivel',reservadoPor:del,quando:del,reservadoEm:del});
    });
    if(ok){toast('Reserva cancelada. O item voltou para a vitrine.');go('sacola')}
  },
  enviar:async b=>{
    const t=(draft.msg||'').trim(),id=b.dataset.id,it=item(id);if(!t||!it)return;
    if(it.exemplo){const e=S.ex[id];if(!e)return;draft.msg='';await w(()=>exRef(id).set({...e,msgs:(e.msgs||[]).slice(-99).concat({de:S.uid,t,em:Date.now()})}));return}
    if(!S.chat||S.chat.erro)return;
    const msgs=(S.chat.msgs||[]).slice(-99).concat({de:S.uid,t:t.slice(0,300),em:Date.now()});
    draft.msg='';await w(()=>S.db.doc('chats/'+id).set({msgs}));
  },
  tecla:b=>{const v=b.dataset.v,c=draft.cod||'';draft.codErr=false;draft.cod=v==='x'?c.slice(0,-1):(c+v).slice(0,4);render()},
  confirmar:async b=>{
    const id=b.dataset.id,it=item(id),cod=draft.cod||'';if(!it||cod.length<4||S.busy)return;
    if(it.exemplo){
      const e=S.ex[id];if(!e)return;
      if(cod!==e.codigo){draft.cod='';draft.codErr=true;return render()}
      if(await w(()=>exRef(id).set({...e,status:'entregue',entregueEm:Date.now()}))){toast('Entrega confirmada!');go(null,{n:'reserva',id})}
      return;
    }
    // O servidor (firestore.rules) só aceita a entrega se o código bater com o de quem reservou.
    S.busy=true;render();
    try{await S.db.doc('items/'+id).update({status:'entregue',entregueEm:Date.now(),codigoInformado:cod});S.busy=false;toast('Entrega confirmada!');go(null,{n:'reserva',id})}
    catch(e){S.busy=false;if(e&&e.code==='permission-denied'){draft.cod='';draft.codErr=true;render()}else{toast(msgErro(e));render()}}
  },
  avaliar:async b=>{
    if(!draft.nota)return toast('Toque nas estrelas para avaliar.');
    const n=draft.nota,a=(draft.agr||'').trim().slice(0,280),id=b.dataset.id,it=item(id),e=S.ex[id];
    if(await w(()=>it&&it.exemplo&&e?exRef(id).set({...e,nota:n,agradecimento:a}):S.db.doc('items/'+id).update({nota:n,agradecimento:a}))){delete draft.nota;delete draft.agr;toast('Avaliação enviada.');render()}
  },
  listaAdd:async()=>{const p=S.lista.concat({id:String(Date.now()),cat:draft.l_cat,det:(draft.l_det||'').trim().slice(0,80)});if(await w(()=>S.db.collection('data/users/'+S.uid).doc('lista').set({pedidos:p}))){draft.l_det='';render()}},
  listaRem:b=>{const p=S.lista.filter(x=>x.id!==b.dataset.id);w(()=>S.db.collection('data/users/'+S.uid).doc('lista').set({pedidos:p}))},
  transpPedir:async b=>{const id=b.dataset.id,d=draft.dia;if(await w(()=>S.db.doc('transportes/'+id).set({pedidoPor:S.uid,dia:d,status:'aberto',criadoEm:Date.now()}))){toast('Pedido enviado aos voluntários.');go(null,{n:'reserva',id})}},
  transpCancelar:b=>w(()=>S.db.doc('transportes/'+b.dataset.id).delete()),
  transpAceitar:async b=>{if(await w(()=>S.db.doc('transportes/'+b.dataset.id).update({status:'aceito',voluntario:S.uid})))toast('Combinado! Abra a conversa para acertar os detalhes.')},
  transpDesistir:b=>w(()=>S.db.doc('transportes/'+b.dataset.id).update({status:'aberto',voluntario:FV().delete()}))
};
document.addEventListener('click',e=>{const b=e.target.closest('[data-act]');if(b&&!b.disabled&&A[b.dataset.act])A[b.dataset.act](b)});
document.addEventListener('submit',e=>{if(e.target.id==='fauth'){e.preventDefault();entrarEmail()}});
document.addEventListener('input',e=>{const t=e.target;if(t.id==='busca'){draft.busca=t.value;filtra()}else if(t.matches('[data-d]'))draft[t.id]=t.value});
document.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.id==='msg'&&!e.isComposing){const b=document.querySelector('[data-act="enviar"]');if(b)A.enviar(b)}});
document.addEventListener('change',async e=>{
  const t=e.target;if(t.id!=='foto'||!t.files||!t.files[0]||!S.uid)return;
  const f=t.files[0];draft.fotoUp=true;render();
  try{
    const dados=await reduz(f);
    if(!dados){toast('Não foi possível usar essa foto. Tente outra.');return}
    const ref=S.db.collection('fotos').doc();
    await ref.set({dono:S.uid,dados,criadoEm:Date.now()});
    S.fotos[ref.id]=dados;draft.foto={id:ref.id};
  }catch(err){console.error(err);toast(err&&err.code?msgErro(err):'Não foi possível ler essa foto. Use uma foto JPG ou PNG.')}
  finally{draft.fotoUp=false;render()}
});
document.addEventListener('compositionstart',()=>S.composing=true);
document.addEventListener('compositionend',()=>{S.composing=false});

if('serviceWorker' in navigator&&/^https?:$/.test(location.protocol))window.addEventListener('load',()=>navigator.serviceWorker.register('sw.js').catch(()=>{}));
init();
