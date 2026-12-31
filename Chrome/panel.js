const el=id=>document.getElementById(id)
let state,first=true
const hints={ask:'Choose existing or new in chat. Review each page read and change here.',existing:'No open command. Websites can still launch pop-ups. Approved sites can be read again.',new:'Only tabs created by this session. Approved sites can be read again.'}
function hint(){el('hint').textContent=hints[el('mode').value]+' Start shares tab titles and sites with Claude when listed.'}
el('mode').onchange=hint
async function refresh(msg={}){
 const s=await chrome.runtime.sendMessage(msg)
 state=s
 el('state').textContent=s.status
 el('state').className=s.status==='Connected'?'live':''
 if(first||s.running)el('mode').value=s.mode
 if(first&&s.running)el('setup').open=false
 first=false
 el('mode').disabled=s.running
 hint()
 el('toggle').disabled=false
 el('toggle').textContent=s.running?'Stop session':'Start session'
 el('toggle').className=s.running?'stop':''
 el('log').textContent=s.history.join('\n')||'No actions yet'
 el('review').hidden=!s.review
 if(s.review){
 const value=JSON.stringify(s.review.details,null,2)+(s.review.origin?'\nGrant Chrome access to '+s.review.origin:'')
 if(el('details').textContent!==value)el('details').textContent=value
 }
}
el('toggle').onclick=()=>refresh(state.running?{stop:true}:{start:true,mode:el('mode').value})
el('deny').onclick=()=>refresh({id:state.review.id,allow:false})
el('allow').onclick=async()=>{
 const {origin,id}=state.review
 try{
 const allow=!origin||await chrome.permissions.request({origins:[origin]})
 await refresh({id,allow})
 }catch(e){el('error').textContent=e.message}
}
el('copy').onclick=async()=>{
 await navigator.clipboard.writeText((await chrome.storage.local.get('key')).key)
 el('copy').textContent='Copied • keep private'
}
refresh()
setInterval(()=>refresh(),500)
