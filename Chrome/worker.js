importScripts('page.js')
const local=chrome.storage.local, session=chrome.storage.session
const sleep=ms=>new Promise(r=>setTimeout(r,ms))
let running=false, mode='ask', status='Stopped', pending, loop=false, epoch=0, request
const created=new Set(), history=[]
const hex=bytes=>Array.from(new Uint8Array(bytes),x=>x.toString(16).padStart(2,'0')).join('')
const ready=(async()=>{
 await local.setAccessLevel({accessLevel:'TRUSTED_CONTEXTS'})
 let {key}=await local.get('key')
 if(!key){key=hex(crypto.getRandomValues(new Uint8Array(32)));await local.set({key})}
 const prefs=await session.get(['running','mode','created'])
 mode=prefs.mode||'ask'
 for(const id of prefs.created||[])created.add(id)
 running=!!prefs.running
 return crypto.subtle.importKey('raw',new TextEncoder().encode(key),{name:'HMAC',hash:'SHA-256'},false,['sign'])
})()
async function sign(data){return hex(await crypto.subtle.sign('HMAC',await ready,new TextEncoder().encode(data)))}
async function exchange(value={}){
 const nonce=crypto.randomUUID(),body=JSON.stringify({nonce,time:Date.now(),...value})
 request=new AbortController()
 const r=await fetch('http://127.0.0.1:37491/bridge',{method:'POST',redirect:'error',credentials:'omit',headers:{'X-Forme':await sign(body)},body,signal:AbortSignal.any([request.signal,AbortSignal.timeout(18000)])})
 if(!r.ok)throw Error('Check pairing key')
 const raw=await r.text()
 if(await sign(raw)!==r.headers.get('X-Forme')||JSON.parse(raw).nonce!==nonce)throw Error('Invalid reply')
 return JSON.parse(raw)
}
function badge(text){chrome.action.setBadgeText({text});chrome.action.setBadgeBackgroundColor({color:text==='!'?'#bc450d':'#087568'})}
function check(ok,message){if(!ok)throw Error(message)}
function web(url){
 const u=new URL(url)
 check(['http:','https:'].includes(u.protocol)&&!u.username&&!u.password&&u.hostname!=='127.0.0.1','Use a normal web page')
 return u
}
function review(job,details,origin){
 return new Promise(resolve=>{
 const done=ok=>{clearTimeout(timer);pending=null;badge(running?'ON':'');resolve(ok)}
 const timer=setTimeout(()=>done(false),Math.max(0,job.expires-Date.now()))
 pending={done,id:job.id,details,origin}
 badge('!')
 if(details.action!=='screenshot')chrome.action.openPopup?.().catch(()=>{})
 })
}
const eligible=t=>!t.incognito&&/^https?:/.test(t.url)&&!t.url.startsWith('http://127.0.0.1')&&(mode!=='new'||created.has(t.id))
async function run(job){
 const a=job.args,k=a.action,id=a.tab,start=epoch
 const active=()=>check(running&&start===epoch&&Date.now()<job.expires,'Stopped or expired')
 active()
 if(k==='wait'){await sleep(Math.max(0,Math.min(a.amount||1000,5000)));return {ok:true}}
 if(k==='list')return {mode,tabs:(await chrome.tabs.query({windowType:'normal'})).filter(eligible).map(t=>({id:t.id,title:t.title,origin:new URL(t.url).origin,active:t.active,group:t.groupId}))}
 if(k==='open'){
 check(mode!=='existing','Existing tabs only')
 const url=web(a.url).href
 check(await review(job,{action:'Open new tab',url}),'Denied or timed out')
 active()
 const t=await chrome.tabs.create({url})
 created.add(t.id);await session.set({created:[...created]})
 return {tab:t.id}
 }
 check(Number.isInteger(id),'Specify tab ID')
 const t=await chrome.tabs.get(id)
 check(eligible(t),'Tab outside current mode')
 const u=web(t.url),origin=u.protocol+'//'+u.hostname+'/*'
 const script=async preview=>{
 active()
 const [r]=await chrome.scripting.executeScript({target:{tabId:id},func:page,args:[{...a,mode,expected:t.url,preview}]})
 check(r.result,'Page changed or control unavailable. Read again.')
 return r.result
 }
 if(k==='focus'){await chrome.windows.update(t.windowId,{focused:true});active();await chrome.tabs.update(id,{active:true});return {tab:id}}
 const needs=['read','scroll','click','type','select','screenshot'].includes(k)
 const granted=needs&&await chrome.permissions.contains({origins:[origin]})
 if(['read','scroll'].includes(k)&&granted&&mode!=='ask')return script(false)
 let detail={action:k,tab:id,site:u.origin,title:t.title}
 if(['click','type','select'].includes(k))Object.assign(detail,await script(true),{text:a.text})
 if(k==='navigate')detail.destination=web(a.url).href
 if(k==='group')detail.name=a.text
 if(k==='screenshot')detail.warning='First click the pinned ForMe icon on the focused tab. All visible content will be sent to Claude.'
 check(await review(job,detail,needs&&!granted?origin:null),'Denied or timed out')
 const current=await chrome.tabs.get(id)
 check(current.url===t.url&&!current.pendingUrl,'Tab changed')
 active()
 switch(k){
 case 'read':case 'click':case 'type':case 'select':case 'scroll':return script(false)
 case 'screenshot':{
 check(current.active,'Focus tab first')
 const image=await chrome.tabs.captureVisibleTab(t.windowId,{format:'jpeg',quality:60})
 const after=await chrome.tabs.get(id)
 check(after.active&&after.url===t.url&&image.length<3800000,'Screen changed or too large')
 return {image:image.split(',')[1]}
 }
 case 'navigate':await chrome.tabs.update(id,{url:detail.destination});break
 case 'back':await chrome.tabs.goBack(id);break
 case 'reload':await chrome.tabs.reload(id);break
 case 'close':await chrome.tabs.remove(id);break
 case 'group':{
 const existing=(await chrome.tabGroups.query({windowId:t.windowId,title:a.text||'ForMe'}))[0]
 const groupId=await chrome.tabs.group({tabIds:[id],...(existing?{groupId:existing.id}:{})})
 if(!existing)await chrome.tabGroups.update(groupId,{title:a.text||'ForMe',color:'cyan'})
 break
 }
 default:throw Error('Unsupported action')
 }
 return {ok:true}
}
async function connect(){
 await ready
 if(loop)return
 loop=true
 while(running){
 const stamp=epoch
 try{
 const j=await exchange(status==='Connected'?{}:{hello:true})
 if(!running||stamp!==epoch)continue
 status='Connected';badge('ON')
 if(!j.id)continue
 let result
 try{result=await run(j)}catch(e){result={error:e.message}}
 if(stamp!==epoch)result={error:'Stopped. Check browser before retrying.'}
 history.unshift(new Date().toLocaleTimeString()+'  '+j.args.action+'  '+(result.error||'OK'));history.length=Math.min(history.length,8)
 await exchange({id:j.id,result})
 }catch(e){if(running){status=e.message==='Failed to fetch'?'Waiting for Desktop':e.message;badge('…');await sleep(2500)}}
 }
 loop=false;status='Stopped';badge('')
}
chrome.runtime.onMessage.addListener((m,s,respond)=>{
 if(s.url!==chrome.runtime.getURL('panel.html'))return
 ready.then(async()=>{
 if(m.start&&!running){
 epoch++;running=true;mode=m.mode;status='Connecting';created.clear()
 await session.set({running,mode,created:[]});connect()
 }
 if(m.stop){
 epoch++;running=false;status='Stopped';request?.abort();pending?.done(false);badge('')
 await session.clear()
 }
 if(pending&&m.id===pending.id)pending.done(m.allow===true)
 respond({running,status,mode,history,review:pending&&{id:pending.id,details:pending.details,origin:pending.origin}})
 })
 return true
})
chrome.alarms.onAlarm.addListener(()=>connect())
chrome.runtime.onInstalled.addListener(()=>chrome.alarms.create('resume',{periodInMinutes:1}))
connect()
