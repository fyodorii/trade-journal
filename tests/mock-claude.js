// بديل محلي لخدمات Claude (قاعدة البيانات والمستخدم والصور والتنزيل) لتجربة الصفحة على جهازك
{const m=new Map(Object.entries(JSON.parse(sessionStorage.mock||'{}'))),ls=new Set,keep=()=>{sessionStorage.mock=JSON.stringify(Object.fromEntries(m));ls.forEach(f=>f())};
const snap=(p)=>({id:p.split('/').pop(),exists:m.has(p),data:()=>m.get(p),metadata:{fromCache:false}});
const doc=p=>({id:p.split('/').pop(),get:async()=>snap(p),set:async d=>{if(window.fail&&--window.fail===0)throw{code:'x'};await new Promise(r=>setTimeout(r,window.slow||0));m.set(p,JSON.parse(JSON.stringify(d)));keep()},update:async d=>{m.set(p,{...m.get(p),...JSON.parse(JSON.stringify(d))});keep()},delete:async()=>{m.delete(p);keep()}});
const db={doc,collection:c=>({doc:(id='t'+Math.random().toString(36).slice(2))=>doc(c+'/'+id),onSnapshot(f){const g=()=>f({docs:[...m.keys()].filter(k=>k.startsWith(c+'/')).map(snap),metadata:{fromCache:false}});ls.add(g);setTimeout(g,+sessionStorage.late||50)}})};
window.claude={use:async n=>({db,user:{id:async()=>'u1'},assets:{upload:async()=>({id:'a1'}),delete:async()=>{}},downloads:{save:async o=>{window.saved=o}}})[n]||null}}
