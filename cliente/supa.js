/* Login e abertura rápida pelo Supabase (etapa 2 da migração).
   Só entra em ação quando o servidor devolve "th" no login (quem está liberado fica na aba Config, linha SUPA_NOVO).
   Se este arquivo não carregar ou o Supabase falhar, o app segue pelo caminho de sempre.
   A chave abaixo é a PÚBLICA (publishable): sozinha ela não lê nada; quem protege os dados é o RLS. */
(function(){
  const BASE='https://vvhksijiwsvbxowrtbjz.supabase.co',PUB='sb_publishable_gyaxjcxAQZpqu04xABiz8Q_sLxSGwTp',K='brius_supa',M='brius_mudou';
  let mem=null,emCurso=null;
  const ler=()=>{try{const v=localStorage.getItem(K);return v?JSON.parse(v):mem}catch(e){return mem}};
  const gravar=s=>{mem=s;try{s?localStorage.setItem(K,JSON.stringify(s)):localStorage.removeItem(K)}catch(e){}};
  const seg=()=>Math.floor(Date.now()/1000);
  async function pedir(caminho,op,ms){
    const c=window.AbortController?new AbortController():null,t=c?setTimeout(()=>c.abort(),ms||10000):0;
    try{const r=await fetch(BASE+caminho,Object.assign({cache:'no-store',signal:c?c.signal:undefined},op,{headers:Object.assign({apikey:PUB,'Content-Type':'application/json'},(op||{}).headers)}));
      const tx=await r.text();let j=null;try{j=tx?JSON.parse(tx):null}catch(e){}
      if(!r.ok){const e=new Error('Supabase '+r.status);e.status=r.status;throw e}return j}
    finally{if(t)clearTimeout(t)}}
  function guardarSessao(j){if(!j||!j.access_token||!j.refresh_token)throw new Error('Sessão não veio');
    const s={a:j.access_token,r:j.refresh_token,x:seg()+(Number(j.expires_in)||3600)};gravar(s);return s}
  const valida=s=>!!(s&&s.a&&s.x-60>seg());
  async function renovar(){
    const s=ler();if(!s)return '';if(valida(s))return s.a; // outra aba já renovou
    try{return guardarSessao(await pedir('/auth/v1/token?grant_type=refresh_token',{method:'POST',body:JSON.stringify({refresh_token:s.r})})).a}
    catch(e){
      if(e.status===400||e.status===401||e.status===403){const d=ler();if(d&&d.r!==s.r&&valida(d))return d.a;gravar(null);return ''} // terminou de verdade
      throw e}} // sem internet: não desconecta ninguém
  // token válido da pessoa; '' = a sessão terminou; erro = sem conexão agora
  async function jwt(){const s=ler();if(!s)return '';if(valida(s))return s.a;
    if(!emCurso)emCurso=(navigator.locks&&navigator.locks.request?navigator.locks.request('brius_supa',renovar):renovar()).finally(()=>{emCurso=null});
    return emCurso}
  window.Supa={
    jwt:jwt,
    async entrar(th){guardarSessao(await pedir('/auth/v1/verify',{method:'POST',body:JSON.stringify({type:'magiclink',token_hash:th})}));try{localStorage.removeItem(M)}catch(e){}},
    sair(){const s=ler();gravar(null);if(s)pedir('/auth/v1/logout?scope=local',{method:'POST',headers:{Authorization:'Bearer '+s.a}}).catch(()=>{})},
    // esta pessoa acabou de mudar algo: a cópia mais velha que isso não serve para abrir a tela
    mudou(){try{localStorage.setItem(M,String(Date.now()))}catch(e){}},
    // a área da pessoa, já montada (o RLS só entrega a linha dela)
    async retrato(){const t=await jwt();if(!t)return null;
      const l=await pedir('/rest/v1/area_cliente?select=dados,atualizado_em',{headers:{Authorization:'Bearer '+t}},8000);const o=l&&l[0];if(!o||!o.dados||!o.dados.ok)return null;
      let m=0;try{m=+localStorage.getItem(M)||0}catch(e){}return Date.parse(o.atualizado_em)>m?o.dados:null}
  };
})();
