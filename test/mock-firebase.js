/* Firebase falso, só para testes: imita a API "compat" usada pelo app e aplica uma cópia em JS das regras de firestore.rules. */
(function(){
  const DEL={__del:true};
  const db={};              // caminho -> dados
  const listeners=new Set();
  let user=null; const authCbs=[]; const contas={};
  const clone=o=>JSON.parse(JSON.stringify(o));
  const tick=f=>setTimeout(f,5);
  const deny=()=>Promise.reject({code:'permission-denied',message:'negado'});
  window.__mockdb=db; window.__denials=[];

  const segs=p=>p.split('/');
  const dadosDe=(st,p)=>st[p]?clone(st[p]):null;
  const keys=o=>Object.keys(o||{});
  const hasOnly=(arr,ok)=>arr.every(k=>ok.includes(k));
  const str=(v,m)=>typeof v==='string'&&v.length<=m;
  const diff=(a,b)=>{const ks=new Set([...keys(a),...keys(b)]);return[...ks].filter(k=>JSON.stringify(a[k])!==JSON.stringify(b[k]))};

  // --- cópia das regras ---
  function podeLer(p,dados){
    const s=segs(p),u=user&&user.uid;
    if(s[0]==='items'||s[0]==='fotos')return true;
    if(!u)return false;
    if(s[0]==='perfis'||s[0]==='transportes')return true;
    if(s[0]==='codigos')return dados?dados.receptor===u:true;
    if(s[0]==='chats')return participante(db,s[1],u);
    if(s[0]==='data'&&s[1]==='users')return s[2]===u;
    return false;
  }
  function participante(st,id,u){
    const it=st['items/'+id];if(!it)return false;
    const tr=st['transportes/'+id];
    return u===it.doadorId||u===(it.reservadoPor||'')||(!!tr&&(tr.voluntario||'')===u);
  }
  function podeEscrever(op,p,antes,depois,stAntes,stDepois){
    const s=segs(p),u=user&&user.uid;if(!u)return false;
    const r=antes,n=depois;
    switch(s[0]){
      case 'perfis':
        if(op==='delete')return s[1]===u;
        return s[1]===u&&hasOnly(keys(n),['nome','bairro','papel','criadoEm'])&&str(n.nome,40)&&n.nome.length>0&&str(n.bairro,60)&&n.bairro.length>0&&str(n.papel,20);
      case 'items':{
        if(op==='create')return hasOnly(keys(n),['titulo','categoria','estado','descricao','tamanho','ponto','bairro','lat','lng','fotoId','retirada','doadorId','status','criadoEm'])&&n.doadorId===u&&n.status==='disponivel'&&str(n.titulo,80)&&n.titulo.length>0&&str(n.ponto,80)&&n.ponto.length>0&&str(n.categoria,30)&&str(n.estado,20)&&str(n.descricao,400)&&str(n.tamanho,30)&&str(n.bairro,60)&&Array.isArray(n.retirada)&&n.retirada.length<=4;
        if(op==='delete')return r.doadorId===u&&r.status==='disponivel';
        const m=diff(r,n);
        const reservando=r.status==='disponivel'&&r.doadorId!==u&&n.status==='reservado'&&n.reservadoPor===u&&hasOnly(m,['status','reservadoPor','quando','reservadoEm']);
        const cancelando=r.status==='reservado'&&(u===r.doadorId||u===r.reservadoPor)&&n.status==='disponivel'&&!('reservadoPor' in n)&&hasOnly(m,['status','reservadoPor','quando','reservadoEm']);
        const cod=stAntes['codigos/'+s[1]];
        const entregando=r.status==='reservado'&&u===r.doadorId&&n.status==='entregue'&&hasOnly(m,['status','entregueEm','codigoInformado'])&&!!cod&&n.codigoInformado===cod.codigo;
        const avaliando=r.status==='entregue'&&u===r.reservadoPor&&hasOnly(m,['nota','agradecimento'])&&Number.isInteger(n.nota)&&n.nota>=1&&n.nota<=5&&str(n.agradecimento,280);
        return reservando||cancelando||entregando||avaliando;}
      case 'codigos':{
        if(op==='delete')return !!r&&(r.receptor===u||r.doador===u);
        const it=stDepois['items/'+s[1]]||{};
        return hasOnly(keys(n),['codigo','receptor','doador'])&&n.receptor===u&&/^[0-9]{4}$/.test(n.codigo)&&it.reservadoPor===u&&it.status==='reservado'&&n.doador===it.doadorId;}
      case 'chats':
        if(op==='delete')return participante(stAntes,s[1],u);
        return participante(stAntes,s[1],u)&&hasOnly(keys(n),['msgs'])&&Array.isArray(n.msgs)&&n.msgs.length<=100;
      case 'transportes':{
        const it=stAntes['items/'+s[1]]||{};
        if(op==='create')return hasOnly(keys(n),['pedidoPor','dia','status','criadoEm'])&&n.pedidoPor===u&&n.status==='aberto'&&str(n.dia,20)&&(it.reservadoPor||'')===u;
        if(op==='delete')return !!r&&(r.pedidoPor===u||it.doadorId===u);
        const m=diff(r,n);
        return hasOnly(m,['status','voluntario'])&&((r.status==='aberto'&&r.pedidoPor!==u&&n.status==='aceito'&&n.voluntario===u)||((r.voluntario||'')===u&&n.status==='aberto'&&!('voluntario' in n)));}
      case 'fotos':
        if(op==='create')return hasOnly(keys(n),['dono','dados','criadoEm'])&&n.dono===u&&typeof n.dados==='string'&&n.dados.length<800000;
        if(op==='delete')return !!r&&r.dono===u;
        return false;
      case 'data':
        return s[1]==='users'&&s[2]===u;
    }
    return false;
  }

  // --- escrita em lote (set/update/delete), com checagem antes de gravar ---
  function aplicar(writes){
    const antes=clone(db),depois=clone(db);
    for(const w of writes){
      const atual=depois[w.p];
      if(w.op==='set')depois[w.p]=limpa(w.d);
      else if(w.op==='update'){if(!atual)return{erro:'not-found'};const x={...atual};for(const k in w.d){if(w.d[k]===DEL)delete x[k];else x[k]=clone(w.d[k])}depois[w.p]=x}
      else delete depois[w.p];
    }
    for(const w of writes){
      const a=antes[w.p]||null,d=depois[w.p]||null;
      const op=w.op==='delete'?'delete':a?'update':'create';
      if(w.op==='update'&&!a)return{erro:'not-found'};
      if(!podeEscrever(op,w.p,a,d,antes,depois)){window.__denials.push(op+' '+w.p);return{erro:'permission-denied'}}
    }
    for(const k of keys(db))delete db[k];Object.assign(db,depois);
    tick(()=>listeners.forEach(l=>l()));
    return{};
  }
  const limpa=d=>{const x={};for(const k in d)if(d[k]!==DEL)x[k]=clone(d[k]);return x};
  const run=writes=>{const r=aplicar(writes);return r.erro?Promise.reject({code:r.erro}):Promise.resolve()};

  let auto=0;const novoId=()=>'id'+(++auto)+Math.random().toString(36).slice(2,8);
  function snapDoc(p){const d=db[p];return{id:segs(p).pop(),exists:!!d,data:()=>d?clone(d):undefined}}
  function docRef(p){
    return{id:segs(p).pop(),path:p,
      get:()=>podeLer(p,db[p])?Promise.resolve(snapDoc(p)):deny(),
      set:d=>run([{op:'set',p,d}]),
      update:d=>run([{op:'update',p,d}]),
      delete:()=>run([{op:'delete',p}]),
      onSnapshot(cb,err){let vivo=true;const l=()=>{if(!vivo)return;if(!podeLer(p,db[p])){err&&err({code:'permission-denied'});return}cb(snapDoc(p))};listeners.add(l);tick(l);return()=>{vivo=false;listeners.delete(l)}}};
  }
  function colRef(p,filtro){
    const lista=()=>keys(db).filter(k=>{const a=segs(k),b=segs(p);return a.length===b.length+1&&k.startsWith(p+'/')}).filter(k=>!filtro||db[k][filtro[0]]===filtro[2]).map(snapDoc);
    return{path:p,
      doc:id=>docRef(p+'/'+(id||novoId())),
      where:(f,op,v)=>colRef(p,[f,op,v]),
      onSnapshot(cb,err){let vivo=true;const l=()=>{if(!vivo)return;const s=segs(p)[0];
        if(!podeLer(p+'/x',null)&&!(s==='codigos'&&filtro&&filtro[2]===(user&&user.uid))){err&&err({code:'permission-denied'});return}
        cb({docs:lista()})};listeners.add(l);tick(l);return()=>{vivo=false;listeners.delete(l)}}};
  }
  const fs={
    collection:p=>colRef(p),doc:p=>docRef(p),useEmulator(){},
    async runTransaction(fn){const writes=[];const tx={get:r=>r.get(),update:(r,d)=>writes.push({op:'update',p:r.path,d}),set:(r,d)=>writes.push({op:'set',p:r.path,d})};await fn(tx);return run(writes)}
  };
  function setUser(u){user=u;tick(()=>{authCbs.forEach(cb=>cb(user));listeners.forEach(l=>l())})}
  const auth={
    languageCode:null,useEmulator(){},
    get currentUser(){return user},
    onAuthStateChanged(cb){authCbs.push(cb);tick(()=>cb(user));return()=>{}},
    getRedirectResult:()=>Promise.resolve({user:null}),
    async signInWithPopup(){const e='cris.google@gmail.com';contas[e]=contas[e]||{senha:null,uid:'uGoogle',displayName:'Cris Araujo'};setUser({uid:contas[e].uid,email:e,displayName:contas[e].displayName});return{}},
    signInWithRedirect:()=>Promise.resolve(),
    async createUserWithEmailAndPassword(e,s){if(!/@/.test(e))throw{code:'auth/invalid-email'};if(contas[e])throw{code:'auth/email-already-in-use'};if(s.length<6)throw{code:'auth/weak-password'};contas[e]={senha:s,uid:'u'+novoId()};setUser({uid:contas[e].uid,email:e,displayName:null});return{}},
    async signInWithEmailAndPassword(e,s){const c=contas[e];if(!c||c.senha!==s)throw{code:'auth/invalid-credential'};setUser({uid:c.uid,email:e,displayName:null});return{}},
    async sendPasswordResetEmail(){window.__reset=(window.__reset||0)+1},
    async signOut(){setUser(null)}
  };
  function GoogleAuthProvider(){}GoogleAuthProvider.prototype.setCustomParameters=function(){};
  const firestore=()=>fs;firestore.FieldValue={delete:()=>DEL};
  const authFn=()=>auth;authFn.GoogleAuthProvider=GoogleAuthProvider;
  window.firebase={apps:[],initializeApp(){this.apps.push({})},auth:authFn,firestore};
})();
