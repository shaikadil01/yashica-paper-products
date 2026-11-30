'use strict';
// Public UI code contains no credentials. Customer values are written only as text nodes.
const byId=id=>document.getElementById(id);
const say=(id,value)=>{byId(id).textContent=value;};
const statuses=['new','contacted','quoted','closed'];
const date=value=>{const d=new Date(value);return Number.isNaN(d.getTime())?'—':d.toLocaleString('en-IN',{dateStyle:'medium',timeStyle:'short',timeZone:'Asia/Kolkata'});};
const workspace=document.body.dataset.admin==='workspace';
let leaving=false;
function clearAndLeave(){if(leaving)return;leaving=true;document.body.replaceChildren();location.replace('/admin');}
async function api(payload){
  const response=await fetch('/api/admin',{method:'POST',headers:{'Content-Type':'application/json'},credentials:'same-origin',cache:'no-store',body:JSON.stringify(payload),signal:AbortSignal.timeout(15000)});
  if(response.status===401&&workspace){clearAndLeave();throw new Error('Session expired.');}
  let data;try{data=await response.json();}catch{throw new Error('Service unavailable. Try again.');}
  if(!response.ok||data.ok!==true)throw new Error(typeof data.message==='string'?data.message:'Request failed.');
  return data;
}
if(!workspace){
  byId('login-form').addEventListener('submit',async e=>{
    e.preventDefault();const button=byId('login-button');if(button.disabled)return;button.disabled=true;say('login-message','Verifying credentials…');
    const password=byId('password').value,otp=byId('otp').value;byId('password').value='';byId('otp').value='';
    try{await api({action:'login',password,otp});location.replace('/admin');}catch(err){say('login-message',err.message);button.disabled=false;}
  });
}else{
  let page=0,filter={status:'',search:''},hasMore=false,selected=null,listVersion=0,detailVersion=0,loading=false,saving=false,loggingOut=false;
  function pagination(){byId('previous').disabled=loading||page===0;byId('next').disabled=loading||!hasMore;}
  function make(tag,value){const el=document.createElement(tag);if(value!==undefined)el.textContent=String(value);return el;}
  function showRows(items){
    const rows=byId('rows');rows.replaceChildren();
    for(const item of items){
      const tr=make('tr'),customer=make('td'),when=make('td',date(item.created_at)),state=make('td'),open=make('td');
      customer.append(make('strong',item.name),make('small',item.company||'Independent enquiry'));
      const badge=make('span',item.status);badge.className='tag';if(statuses.includes(item.status))badge.dataset.state=item.status;state.append(badge);
      const button=make('button','Open');button.type='button';button.className='secondary open-button';button.addEventListener('click',()=>openDetail(item.id));open.append(button);
      tr.append(customer,when,state,open);rows.append(tr);
    }
  }
  async function list(){
    const version=++listVersion;loading=true;pagination();say('list-message','Loading enquiries…');byId('rows').replaceChildren();
    try{const data=await api({action:'list',...filter,page});if(version!==listVersion||leaving)return;hasMore=data.hasMore;showRows(data.items);say('page-label',`Page ${page+1}`);say('list-message',data.items.length?'': 'No enquiries match these filters.');}
    catch(err){if(version===listVersion&&!leaving){hasMore=false;say('list-message',err.message);}}
    finally{if(version===listVersion&&!leaving){loading=false;pagination();}}
  }
  async function stats(){try{const {counts}=await api({action:'stats'});if(leaving)return;let total=0;for(const state of statuses){const n=Number(counts[state]);say('count-'+state,n.toLocaleString('en-IN'));total+=n;}say('count-all',total.toLocaleString('en-IN'));}catch{if(!leaving){for(const state of ['all',...statuses])say('count-'+state,'—');}}}
  async function openDetail(id){
    if(saving||leaving)return;const version=++detailVersion;selected=null;byId('detail-content').hidden=true;byId('empty-detail').hidden=true;say('detail-notice','Loading request…');
    try{const {record}=await api({action:'detail',id});if(version!==detailVersion||leaving)return;selected=record;for(const key of ['name','id','company','email','message'])say('detail-'+key,record[key]||'—');say('detail-date',date(record.created_at));byId('new-status').value=record.status;byId('detail-content').hidden=false;say('detail-notice','');if(matchMedia('(max-width: 900px)').matches)byId('detail-content').scrollIntoView({block:'nearest'});}
    catch(err){if(version===detailVersion&&!leaving){byId('empty-detail').hidden=false;say('detail-notice',err.message);}}
  }
  byId('filters').addEventListener('submit',e=>{e.preventDefault();filter={status:byId('status-filter').value,search:byId('search').value.trim()};page=0;list();});
  byId('previous').addEventListener('click',()=>{if(page>0&&!loading){page--;list();}});
  byId('next').addEventListener('click',()=>{if(hasMore&&!loading){page++;list();}});
  byId('refresh').addEventListener('click',()=>{if(!loading){list();stats();if(selected&&!saving)openDetail(selected.id);}});
  byId('status-form').addEventListener('submit',async e=>{
    e.preventDefault();if(!selected||saving)return;const status=byId('new-status').value;if(status===selected.status){say('detail-notice','No changes to save.');return;}
    saving=true;const button=byId('save-status');button.disabled=true;const id=selected.id,expected=selected.status;say('detail-notice','Saving status…');
    try{await api({action:'update',id,expected,status});if(!leaving){selected.status=status;say('detail-notice','Status updated.');list();stats();}}
    catch(err){if(!leaving)say('detail-notice',err.message);}
    finally{saving=false;if(!leaving)button.disabled=false;}
  });
  byId('logout').addEventListener('click',async()=>{if(loggingOut)return;loggingOut=true;byId('logout').disabled=true;try{await api({action:'logout'});clearAndLeave();}catch(err){if(!leaving){say('list-message','Sign out failed. '+err.message);loggingOut=false;byId('logout').disabled=false;}}});
  // Clear customer data when the server's absolute session lifetime ends, without polling.
  setTimeout(clearAndLeave,Math.max(0,Math.min(3600000,Number(document.body.dataset.sessionMs)||0)));
  // Remove sensitive DOM content before the page enters browser history cache.
  addEventListener('pagehide',()=>{document.body.replaceChildren();});
  addEventListener('pageshow',event=>{if(event.persisted)location.replace('/admin');});
  list();stats();
}
