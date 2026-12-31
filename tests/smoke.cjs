// Run in a disposable test profile only. No user data is needed.
const {chromium}=require('playwright'), path=require('node:path'), assert=require('node:assert/strict')
const {spawn}=require('node:child_process')
const fs=require('node:fs')
const ext=fs.mkdtempSync(path.join(require('node:os').tmpdir(),'forme-test-'))
fs.cpSync(path.resolve('Chrome'),ext,{recursive:true})
const file=path.join(ext,'manifest.json'), manifest=JSON.parse(fs.readFileSync(file))
// Test profile only. Headless Chromium cannot click the toolbar to grant activeTab.
manifest.host_permissions.push('<all_urls>')
fs.writeFileSync(file,JSON.stringify(manifest))
let ctx,child,seq=0
const site=require('node:http').createServer((req,res)=>{
 res.writeHead(200,{'content-type':'text/html'})
 res.end('<title>ForMe test</title><input placeholder="Your topic"><button onclick="document.querySelector(\'p\').innerText=document.querySelector(\'input\').value">Show</button><p>Ready</p><input type="password">')
})
const delay=n=>new Promise(r=>setTimeout(r,n))
async function main(){
 site.listen(0,'127.0.0.1')
 ctx=await chromium.launchPersistentContext('',{channel:'chromium',headless:true,args:['--disable-extensions-except='+ext,'--load-extension='+ext]})
 const tab=ctx.pages()[0]
 const url='http://localhost:'+site.address().port
 await tab.goto(url)
 const sw=ctx.serviceWorkers()[0]||await ctx.waitForEvent('serviceworker')
 const panel=await ctx.newPage()
 await panel.goto(new URL(sw.url()).origin.replace(/^null$/,'chrome-extension://hkifpofpgicehgmaghihhcmcldghabbd')+'/panel.html')
 await panel.waitForSelector('#toggle:enabled')
 const key=await sw.evaluate(async()=>(await chrome.storage.local.get('key')).key)
 child=spawn(process.execPath,['Desktop/server.cjs'],{env:{...process.env,FORME_KEY:key},stdio:['pipe','pipe','inherit']})
 const queue=new Map()
 require('node:readline').createInterface({input:child.stdout}).on('line',line=>{
 const {id,result}=JSON.parse(line);queue.get(id)?.(result)
 })
 function rpc(method,params){
 const id=++seq
 return new Promise(resolve=>{queue.set(id,resolve);child.stdin.write(JSON.stringify({jsonrpc:'2.0',id,method,params})+'\n')})
 }
 assert.equal((await rpc('initialize',{protocolVersion:'2025-06-18'})).protocolVersion,'2025-06-18')
 assert.equal((await rpc('tools/list')).tools[0].name,'browser')
 assert.equal((await fetch('http://127.0.0.1:37491/bridge',{method:'POST'})).status,403)
 async function act(action,extra={},approval){
 const p=rpc('tools/call',{name:'browser',arguments:{action,...extra}})
 if(approval){
 await panel.waitForSelector('#review:visible',{timeout:5000})
 await panel.click('#'+approval)
 await panel.waitForSelector('#review',{state:'hidden',timeout:5000})
 }
 const r=await p
 console.log(action,r.isError?r.content[0].text:'ok')
 if(r.content[0].type==='image')return r.content[0].data
 try{return JSON.parse(r.content[0].text)}catch{return {error:r.content[0].text}}
 }
 await panel.selectOption('#mode','existing')
 await panel.click('#toggle')
 await delay(900)
 const list=await act('list')
 assert.equal(list.mode,'existing')
 const id=list.tabs.find(t=>t.title==='ForMe test').id
 assert.ok((await act('open',{url})).error)

 const read=await act('read',{tab:id})
 assert.equal(read.controls.length,2)
 await act('type',{tab:id,ref:0,text:'hello'},'allow')
 await act('click',{tab:id,ref:1},'deny')
 assert.equal(await tab.textContent('p'),'Ready')
 await act('click',{tab:id,ref:1},'allow')
 assert.equal(await tab.textContent('p'),'hello')
 await act('focus',{tab:id})
 assert.ok((await act('screenshot',{tab:id},'allow')).length>200)
 await panel.click('#toggle')
 await panel.selectOption('#mode','new')
 await panel.click('#toggle')
 await delay(750)
 assert.equal((await act('list')).tabs.length,0)
 const opened=await act('open',{url},'allow')
 assert.ok(opened.tab)
 await delay(400)
 assert.equal((await act('list')).tabs.length,1)
 await act('close',{tab:opened.tab},'allow')
 await panel.click('#toggle')
 console.log('PASS')
}
const timer=setTimeout(()=>process.exit(2),50000)
main().catch(e=>{console.error(e);process.exitCode=1}).finally(async()=>{clearTimeout(timer);child?.kill();await ctx?.close();site.close()})
