"use client";
import { useEffect, useState } from "react";
import { BookOpen, Code2, FileText, Files, LayoutTemplate, Plus, Search, Settings, Star, Trash2, Copy, Download } from "lucide-react";
import { listProjects, removeProject, saveProject } from "@/lib/db";
import { starterFiles, type StudioProject } from "@/lib/types";
import { downloadBlob, safeFilename } from "@/lib/utils";
import { exportProjectZip, importSourceFile } from "@/engines/import-export/browser";
import { createDocx, createEpub, readEpub } from "@/engines/import-export/document";
import { recognizeImage } from "@/engines/import-export/ocr";
import { extractPdfText, ocrPdf } from "@/engines/import-export/pdf";
import RichTextStudio from "@/components/RichTextStudio";
import DesignCanvas from "@/components/DesignCanvas";
import EpubReader from "@/components/EpubReader";
import PdfAnnotator from "@/components/PdfAnnotator";

const quick = [
  {label:"New HTML Project",sub:"HTML, CSS ও JavaScript",icon:Code2,kind:"html"},
  {label:"Create New Book",sub:"বই লেখা শুরু করুন",icon:BookOpen,kind:"book"},
  {label:"Create Document",sub:"নতুন ডকুমেন্ট",icon:FileText,kind:"document"},
  {label:"Open HTML Editor",sub:"কোড ও লাইভ প্রিভিউ",icon:Code2,kind:"html"}
] as const;

export default function Home() {
  const [projects,setProjects]=useState<StudioProject[]>([]);
  const [query,setQuery]=useState("");
  const [active,setActive]=useState<"home"|"editor"|"books"|"files"|"settings"|"design"|"rich"|"epub"|"pdf">("home");
  const [selected,setSelected]=useState<StudioProject|null>(null);
  const [notice,setNotice]=useState("");
  const [account,setAccount]=useState<{id:string;email:string;name:string|null;role:string}|null>(null);
  const [authMode,setAuthMode]=useState<"login"|"register">("login");
  const [authName,setAuthName]=useState(""); const [authEmail,setAuthEmail]=useState(""); const [authPassword,setAuthPassword]=useState("");
  const [adminUsers,setAdminUsers]=useState<Array<{id:string;name:string|null;email:string;role:string;plan:string}>>([]);
  async function refresh(){setProjects((await listProjects()).sort((a,b)=>b.updatedAt-a.updatedAt));}
  useEffect(()=>{refresh();fetch("/api/auth/session").then(r=>r.json()).then(d=>setAccount(d.user||null)).catch(()=>{});},[]);
  async function authenticate(){
    const endpoint=authMode==="register"?"/api/auth/register":"/api/auth/login";
    const payload=authMode==="register"?{name:authName,email:authEmail,password:authPassword}:{email:authEmail,password:authPassword};
    const r=await fetch(endpoint,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(payload)}); const d=await r.json();
    if(!r.ok){setNotice(d.error||"Authentication failed");return;} if(d.mfaRequired){const code=prompt("Authenticator app-এর ৬ সংখ্যার কোড দিন");if(!code)return;const vr=await fetch("/api/auth/mfa/verify-login",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({email:authEmail,password:authPassword,code})});const vd=await vr.json();if(!vr.ok){setNotice(vd.error||"MFA verification failed");return;}setAccount(vd.user);}else if(d.user){setAccount(d.user);}else{setNotice(d.message||"ইমেইল যাচাইয়ের নির্দেশনা পাঠানো হয়েছে।");return;}setNotice("অ্যাকাউন্টে সফলভাবে প্রবেশ করেছেন।");setAuthPassword("");
  }
  async function cloudSync(direction:"push"|"pull"){
    if(!account){setNotice("Cloud Sync-এর জন্য আগে লগইন করুন।");return;}
    const r=await fetch("/api/projects/sync",direction==="push"?{method:"PUT",headers:{"Content-Type":"application/json"},body:JSON.stringify(projects)}:{});
    const d=await r.json(); if(!r.ok){setNotice(d.error||"Cloud sync failed");return;}
    if(direction==="pull"){for(const p of d.projects as StudioProject[])await saveProject(p);await refresh();}
    setNotice(direction==="push"?`${d.synced}টি প্রজেক্ট ক্লাউডে সিঙ্ক হয়েছে।`:`${(d.projects||[]).length}টি ক্লাউড প্রজেক্ট লোকালে আনা হয়েছে।`);
  }
  async function startCheckout(){const phone=prompt("পেমেন্টের জন্য বাংলাদেশি মোবাইল নম্বর দিন (01XXXXXXXXX)");if(!phone)return;const r=await fetch("/api/payments/checkout",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({phone})});const d=await r.json();if(!r.ok){setNotice(d.error||"Checkout unavailable");return;}window.location.href=d.url;}
  async function setupMfa(){const r=await fetch("/api/auth/mfa");const d=await r.json();if(!r.ok){setNotice(d.error||"MFA setup failed");return;}const code=prompt(`Google Authenticator / Authy-তে এই secret যোগ করুন: ${d.secret}\nতারপর ৬ সংখ্যার কোড দিন`);if(!code)return;const v=await fetch("/api/auth/mfa",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({code})});const vd=await v.json();setNotice(v.ok?"MFA চালু হয়েছে। পরবর্তী লগইনে authenticator code লাগবে।":vd.error||"MFA verification failed");}
  async function disableMfa(){const code=prompt("Authenticator app-এর ৬ সংখ্যার কোড দিন");if(!code)return;const r=await fetch("/api/auth/mfa",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({code,disable:true})});const d=await r.json();setNotice(r.ok?"MFA বন্ধ করা হয়েছে।":d.error||"MFA update failed");}
  async function loadAdminUsers(){const r=await fetch("/api/admin/users");const d=await r.json();if(!r.ok){setNotice(d.error||"Admin data unavailable");return;}setAdminUsers(d.users);}
  async function setUserPlan(userId:string,plan:"FREE"|"PRO"){const r=await fetch("/api/admin/users",{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify({userId,plan})});const d=await r.json();if(!r.ok){setNotice(d.error||"Update failed");return;}await loadAdminUsers();}

  async function create(kind:"html"|"book"|"document"){
    const title=kind==="html"?"নতুন HTML প্রজেক্ট":kind==="book"?"নতুন বই":"নতুন ডকুমেন্ট";
    const p:StudioProject={id:crypto.randomUUID(),title,kind,files:kind==="html"?starterFiles():[{id:crypto.randomUUID(),name:"content.txt",type:"txt",content:""}],favorite:false,updatedAt:Date.now()};
    await saveProject(p); await refresh(); setSelected(p); setActive(kind==="html"?"editor":kind==="book"?"books":"files");
  }
  async function update(p:StudioProject){await saveProject(p);setSelected({...p,updatedAt:Date.now()});await refresh();}
  async function exportProject(p:StudioProject){
    const data=JSON.stringify(p,null,2);downloadBlob(new Blob([data],{type:"application/json"}),safeFilename(p.title)+".reza.json");
  }
  async function importProject(file?:File){
    if(!file)return;
    try{const p=JSON.parse(await file.text()) as StudioProject;if(!p.title||!Array.isArray(p.files))throw new Error("invalid");p.id=crypto.randomUUID();await saveProject(p);await refresh();setNotice("প্রজেক্ট ইমপোর্ট হয়েছে");}
    catch{setNotice("এই ফাইলটি বৈধ Reza Studio project নয়।")}
  }
  const filtered=projects.filter(p=>p.title.toLowerCase().includes(query.toLowerCase()));
  return <div className="app-shell">
    <header className="topbar"><div className="brand"><span className="brand-mark">R</span><span>REZA WRITTING STUDIO</span></div><div className="top-actions"><button className="icon-btn" aria-label="Search"><Search size={18}/></button><button className="icon-btn" onClick={()=>setActive("settings")} aria-label="Settings"><Settings size={18}/></button></div></header>
    <main className="main">
      {active==="home"&&<><section className="hero"><div><span className="pill">CREATIVE WORKSPACE</span><h1>আপনার সৃজনশীলতার<br/>সম্পূর্ণ স্টুডিও</h1><p>লিখুন, কোড করুন, ডিজাইন করুন এবং প্রকাশ করুন—এক জায়গায়।</p></div><button className="btn-primary" onClick={()=>create("html")}><Plus size={17} style={{verticalAlign:"middle",marginRight:5}}/> নতুন প্রজেক্ট</button></section>
      <div className="section-head"><h2>দ্রুত শুরু করুন</h2><span className="muted">Quick Actions</span></div><div className="grid">{quick.map(q=><button className="card action-card" key={q.label} onClick={()=>create(q.kind)}><span className="action-icon"><q.icon size={21}/></span><span><strong>{q.label}</strong><br/><small className="muted">{q.sub}</small></span></button>)}</div>
      <div className="section-head"><h2>Advanced Tools</h2><span className="muted">Design · Rich Text · EPUB · PDF</span></div><div className="grid"><button className="card action-card" onClick={()=>setActive("design")}>🎨 Advanced Design Canvas</button><button className="card action-card" onClick={()=>setActive("rich")}>📝 Rich Text & Page Layout</button><button className="card action-card" onClick={()=>setActive("epub")}>📚 EPUB Reader</button><button className="card action-card" onClick={()=>setActive("pdf")}>📑 PDF Annotation Studio</button></div><div className="section-head"><h2>সাম্প্রতিক প্রজেক্ট</h2><span className="muted">{projects.length} টি</span></div>
      <label className="field"><span>প্রজেক্ট খুঁজুন</span><input className="input" placeholder="নাম দিয়ে সার্চ..." value={query} onChange={e=>setQuery(e.target.value)}/></label>
      {filtered.length===0?<div className="card empty">এখনো কোনো প্রজেক্ট নেই। নতুন প্রজেক্ট তৈরি করে শুরু করুন।</div>:<div className="grid">{filtered.map(p=><article className="card" key={p.id}><div style={{display:"flex",justifyContent:"space-between",gap:8}}><span className="pill">{p.kind.toUpperCase()}</span><button className="icon-btn" style={{color:"var(--blue)",background:"white",border:0}} onClick={()=>update({...p,favorite:!p.favorite})}><Star size={17} fill={p.favorite?"#ffc928":"none"}/></button></div><h3 style={{margin:"13px 0 5px"}}>{p.title}</h3><small className="muted">{new Date(p.updatedAt).toLocaleString("bn-BD")}</small><div className="toolbar" style={{padding:"12px 0 0"}}><button onClick={()=>{setSelected(p);setActive(p.kind==="html"?"editor":p.kind==="book"?"books":"files")}}>খুলুন</button><button onClick={()=>exportProject(p)}><Download size={14}/></button><button onClick={async()=>{await saveProject({...p,id:crypto.randomUUID(),title:p.title+" (কপি)"});refresh();}}><Copy size={14}/></button><button onClick={async()=>{if(confirm("প্রজেক্টটি মুছে ফেলবেন?")){await removeProject(p.id);refresh();}}}><Trash2 size={14}/></button></div></article>)}</div>}</>}
      {active==="editor"&&<StudioEditor project={selected} onSave={update} onBack={()=>setActive("home")}/>}
      {active==="books"&&<WritingEditor project={selected} onSave={update} onBack={()=>setActive("home")} title="Book Writing Studio"/>}
      {active==="files"&&<WritingEditor project={selected} onSave={update} onBack={()=>setActive("home")} title="Document Studio"/>}
      {active==="design"&&<><div className="section-head"><button className="btn-secondary" onClick={()=>setActive("home")}>← Dashboard</button><h2>Advanced Design Canvas</h2></div><DesignCanvas/></>}
      {active==="rich"&&<><div className="section-head"><button className="btn-secondary" onClick={()=>setActive("home")}>← Dashboard</button><h2>Rich Text & Page Layout Studio</h2></div><RichTextStudio initialHtml="<h1>নতুন ডকুমেন্ট</h1><p>এখানে লেখা শুরু করুন…</p>" onChange={()=>{}}/></>}
      {active==="epub"&&<><div className="section-head"><button className="btn-secondary" onClick={()=>setActive("home")}>← Dashboard</button><h2>EPUB Reader</h2></div><EpubReader/></>}
      {active==="pdf"&&<><div className="section-head"><button className="btn-secondary" onClick={()=>setActive("home")}>← Dashboard</button><h2>PDF Annotation Studio</h2></div><PdfAnnotator/></>}
      {active==="settings"&&<section className="card"><h2>সেটিংস ও অ্যাকাউন্ট</h2><p className="muted">প্রজেক্ট প্রথমে এই ডিভাইসে IndexedDB-তে থাকে। PostgreSQL কনফিগার করলে লগইন করে ক্লাউডে সিঙ্ক করতে পারবেন।</p>
      {account?<><p><strong>{account.name||account.email}</strong> · {account.role}</p><div className="toolbar"><button className="btn-secondary" onClick={()=>cloudSync("push")}>লোকাল → Cloud Sync</button><button className="btn-secondary" onClick={()=>cloudSync("pull")}>Cloud → লোকাল Restore</button><button className="btn-secondary" onClick={setupMfa}>MFA সেটআপ</button><button className="btn-secondary" onClick={disableMfa}>MFA বন্ধ করুন</button><button className="btn-primary" onClick={startCheckout}>PRO Subscription কিনুন</button><button className="btn-secondary" onClick={async()=>{await fetch("/api/auth/logout",{method:"POST"});setAccount(null);setNotice("লগআউট হয়েছে।")}}>Logout</button></div>{account.role==="ADMIN"&&<div style={{marginTop:20}}><h3>Admin · User Management</h3><button className="btn-secondary" onClick={loadAdminUsers}>ব্যবহারকারীর তালিকা</button>{adminUsers.map(u=><div className="toolbar" key={u.id} style={{justifyContent:"space-between",borderBottom:"1px solid #e7ebf2",padding:"8px 0"}}><span>{u.name||u.email} · {u.role} · {u.plan}</span><button onClick={()=>setUserPlan(u.id,u.plan==="PRO"?"FREE":"PRO")}>{u.plan==="PRO"?"Set FREE":"Grant PRO"}</button></div>)}</div>}</>
      :<><h3>{authMode==="login"?"লগইন":"নতুন অ্যাকাউন্ট তৈরি"}</h3>{authMode==="register"&&<label className="field">নাম<input className="input" value={authName} onChange={e=>setAuthName(e.target.value)}/></label>}<label className="field">ইমেইল<input className="input" type="email" value={authEmail} onChange={e=>setAuthEmail(e.target.value)}/></label><label className="field">পাসওয়ার্ড<input className="input" type="password" value={authPassword} onChange={e=>setAuthPassword(e.target.value)} /></label><div className="toolbar"><button className="btn-primary" onClick={authenticate}>{authMode==="login"?"Login":"Register"}</button><button className="btn-secondary" onClick={()=>setAuthMode(authMode==="login"?"register":"login")}>{authMode==="login"?"নতুন অ্যাকাউন্ট":"আগে অ্যাকাউন্ট আছে? Login"}</button>{authMode==="login"&&<button className="btn-secondary" onClick={async()=>{const email=prompt("অ্যাকাউন্টের ইমেইল দিন");if(!email)return;const r=await fetch("/api/auth/resend-verification",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({email})});const d=await r.json();setNotice(d.message||d.error||"অনুরোধ সম্পন্ন");}}>Verification email আবার পাঠান</button>}{authMode==="login"&&<button className="btn-secondary" onClick={async()=>{const email=prompt("অ্যাকাউন্টের ইমেইল দিন");if(!email)return;const r=await fetch("/api/auth/forgot-password",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({email})});const d=await r.json();setNotice(d.message||d.error||"অনুরোধ সম্পন্ন");}}>পাসওয়ার্ড ভুলে গেছেন?</button>}</div></>}
      <label className="field">প্রজেক্ট ইমপোর্ট (Reza JSON)<input type="file" accept=".json,.reza.json" onChange={e=>importProject(e.target.files?.[0])}/></label><button className="btn-secondary" onClick={()=>setActive("home")}>ড্যাশবোর্ডে ফিরুন</button>{notice&&<p role="status">{notice}</p>}</section>}
    </main>
    <nav className="bottom-nav"><div className="bottom-inner">{[["home","Home",LayoutTemplate],["editor","Editor",Code2],["books","Books",BookOpen],["files","Files",Files],["settings","Settings",Settings]].map(([id,label,Icon])=>{const I=Icon as typeof LayoutTemplate;return <button className={`nav-item ${active===id?"active":""}`} key={id as string} onClick={()=>setActive(id as typeof active)}><I size={19}/>{label as string}</button>})}</div></nav>
  </div>;
}

function StudioEditor({project,onSave,onBack}:{project:StudioProject|null;onSave:(p:StudioProject)=>void;onBack:()=>void}){
  const [p,setP]=useState<StudioProject|null>(project);const [tab,setTab]=useState("index.html");const [visual,setVisual]=useState(false);const [device,setDevice]=useState("100%");
  useEffect(()=>setP(project),[project]);
  if(!p)return <div className="card empty">প্রথমে একটি HTML প্রজেক্ট তৈরি বা খুলুন। <button onClick={onBack}>ফিরে যান</button></div>;
  const currentProject:StudioProject=p;
  const activeFile=currentProject.files.find(f=>f.name===tab)||currentProject.files[0];
  const html=currentProject.files.find(f=>f.name.endsWith(".html"))?.content||"";
  const css=currentProject.files.filter(f=>f.name.endsWith(".css")).map(f=>`<style>${f.content}</style>`).join("");
  const js=currentProject.files.filter(f=>f.name.endsWith(".js")).map(f=>`<script>${f.content.replace(/<\/script/gi,"<\\/script")}</script>`).join("");
  const srcDoc=`<!doctype html><html><head><meta charset="utf-8">${css}</head><body>${html.replace(/<link[^>]+stylesheet[^>]*>/gi,"").replace(/<script[^>]*src=["'][^"']+["'][^>]*><\/script>/gi,"")}${js}<script>
  const channel="reza-preview-v1";
  function send(el,kind){parent.postMessage({channel,kind,html:document.body.innerHTML,selector:getPath(el),text:el.innerText,style:el.getAttribute('style')||''},"*")}
  function getPath(el){let path=[];while(el&&el!==document.body){let n=1,s=el;while(s.previousElementSibling){s=s.previousElementSibling;n++}path.unshift(el.tagName.toLowerCase()+':nth-child('+n+')');el=el.parentElement}return 'body>'+path.join('>')}
  window.addEventListener('message',e=>{if(e.data?.channel!==channel)return;let el;try{el=document.querySelector(e.data.selector)}catch{}if(!el)return;if(e.data.kind==='text')el.innerText=e.data.value;if(e.data.kind==='style')el.setAttribute('style',e.data.value);send(el,'changed')});
  document.addEventListener('click',e=>{if(!window.__visual)return;e.preventDefault();e.stopPropagation();send(e.target,'select')},true);
  window.addEventListener('message',e=>{if(e.data?.channel===channel&&e.data.kind==='visual')window.__visual=e.data.value});
  <\/script></body></html>`;
  function change(content:string){
    const next:StudioProject={...currentProject,files:currentProject.files.map(f=>f.id===activeFile.id?{...f,content}:f),updatedAt:Date.now()};
    setP(next);
  }
  function save(){onSave(currentProject);}
  function addFile(){
    const name=prompt("File name (e.g. about.html)");if(!name||currentProject.files.some(f=>f.name===name))return;
    const type=name.endsWith(".css")?"css":name.endsWith(".js")?"js":name.endsWith(".html")?"html":"txt";
    const f={id:crypto.randomUUID(),name,type: type as "html"|"css"|"js"|"txt",content:""};
    const next:StudioProject={...currentProject,files:[...currentProject.files,f],updatedAt:Date.now()};
    setP(next);
    setTab(name);
  }
  function download(){const blob=new Blob([activeFile.content],{type:activeFile.type==="html"?"text/html":"text/plain"});const a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download=activeFile.name;a.click();URL.revokeObjectURL(a.href);}
  return <><div className="section-head"><div><button className="btn-secondary" onClick={onBack}>← Dashboard</button><h2 style={{marginTop:10}}>{currentProject.title}</h2></div><button className="btn-primary" onClick={save}>Save Project</button></div>
  <div className="workspace"><section className="editor-panel"><div className="panel-head"><strong>HTML CODE STUDIO</strong><span className="status">Local autosave ready</span></div><div className="tabs">{currentProject.files.map(f=><button key={f.id} className={`tab ${tab===f.name?"active":""}`} onClick={()=>setTab(f.name)}>{f.name}</button>)}<button className="tab" onClick={addFile}>+ File</button></div><textarea className="codearea" spellCheck={false} value={activeFile.content} onChange={e=>change(e.target.value)} aria-label={`${activeFile.name} source`}/><div className="toolbar"><button onClick={()=>change(activeFile.content.replace(/[ \t]+$/gm,"").replace(/\n{3,}/g,"\n\n"))}>Format whitespace</button><button onClick={download}>Export file</button><button onClick={async()=>{const blob=await exportProjectZip(currentProject);downloadBlob(blob,safeFilename(currentProject.title)+".zip");}}>Export ZIP</button><label className="tab" style={{cursor:"pointer"}}>Import files<input hidden type="file" accept=".html,.htm,.css,.js,.mjs,.txt,.zip" onChange={async e=>{const f=e.target.files?.[0];if(!f)return;try{const imported=await importSourceFile(f);const next:StudioProject={...currentProject,files:[...currentProject.files,...imported],updatedAt:Date.now()};setP(next);setTab(imported[0].name);}catch(err){alert(err instanceof Error?err.message:"Import failed");}e.currentTarget.value="";}}/></label><button onClick={()=>window.print()}>Print / PDF</button><button onClick={save}>Save</button></div></section>
  <section className="preview-panel"><div className="panel-head"><strong>LIVE PREVIEW</strong><div><button className="icon-btn" onClick={()=>setVisual(!visual)}>{visual?"Exit Visual Edit":"Visual Edit"}</button></div></div><div className="toolbar"><button onClick={()=>setDevice("390px")}>Mobile</button><button onClick={()=>setDevice("768px")}>Tablet</button><button onClick={()=>setDevice("100%")}>Desktop</button><button onClick={()=>{const f=document.querySelector<HTMLIFrameElement>("#preview");f?.contentWindow?.location.reload()}}>Refresh</button></div><iframe id="preview" className="preview-frame" title="HTML live preview" sandbox="allow-scripts" srcDoc={srcDoc} style={{width:device,maxWidth:"100%",display:"block",margin:"auto"}} ref={el=>{if(el)el.onload=()=>el.contentWindow?.postMessage({channel:"reza-preview-v1",kind:"visual",value:visual},"*")}} onLoad={e=>e.currentTarget.contentWindow?.postMessage({channel:"reza-preview-v1",kind:"visual",value:visual},"*")}/><div className="toolbar"><span className="muted" style={{fontSize:12}}>Preview is sandboxed. Visual Edit supports text and inline styles on selectable elements; complex script-driven DOM changes may not round-trip.</span></div></section></div>
  <VisualBridge onChange={(selector,value,kind)=>{const frame=document.querySelector<HTMLIFrameElement>("#preview");frame?.contentWindow?.postMessage({channel:"reza-preview-v1",kind,selector,value},"*");const htmlFile=currentProject.files.find(f=>f.name.toLowerCase().endsWith(".html"));if(!htmlFile)return;try{const doc=new DOMParser().parseFromString(htmlFile.content,"text/html");const el=doc.querySelector(selector);if(!el)return;if(kind==="text")el.textContent=value;else el.setAttribute("style",value);const updated="<!doctype html>\n"+doc.documentElement.outerHTML;const next:StudioProject={...currentProject,files:currentProject.files.map(f=>f.id===htmlFile.id?{...f,content:updated}:f),updatedAt:Date.now()};setP(next);}catch{alert("এই উপাদানটির পরিবর্তন HTML source-এ প্রয়োগ করা যায়নি।")}}}/>
  </>;
}
function VisualBridge({onChange}:{onChange:(s:string,v:string,k:"text"|"style")=>void}){
  const [selection,setSelection]=useState<{selector:string;text:string;style:string}|null>(null);
  useEffect(()=>{const fn=(e:MessageEvent)=>{const frame=document.querySelector<HTMLIFrameElement>("#preview");if(e.source!==frame?.contentWindow)return;if(e.data?.channel==="reza-preview-v1"&&e.data.kind==="select")setSelection({selector:e.data.selector,text:e.data.text||"",style:e.data.style||""});};window.addEventListener("message",fn);return()=>window.removeEventListener("message",fn)},[]);
  if(!selection)return null;
  return <div className="card" style={{marginTop:14}}><strong>Selected Preview Element</strong><label className="field">Text<input className="input" value={selection.text} onChange={e=>setSelection({...selection,text:e.target.value})}/></label><label className="field">Inline CSS<input className="input" value={selection.style} onChange={e=>setSelection({...selection,style:e.target.value})}/></label><div className="toolbar"><button onClick={()=>onChange(selection.selector,selection.text,"text")}>Apply Text</button><button onClick={()=>onChange(selection.selector,selection.style,"style")}>Apply Style</button></div></div>;
}
function WritingEditor({project,onSave,onBack,title}:{project:StudioProject|null;onSave:(p:StudioProject)=>void;onBack:()=>void;title:string}){
 const [p,setP]=useState<StudioProject|null>(project);const [body,setBody]=useState(project?.files[0]?.content||"");const [rtl,setRtl]=useState(false);const [busy,setBusy]=useState(false);const [message,setMessage]=useState("");
 useEffect(()=>{setP(project);setBody(project?.files[0]?.content||"")},[project]);
 if(!p)return <div className="card empty">ড্যাশবোর্ড থেকে একটি বই বা ডকুমেন্ট তৈরি করুন।</div>;
 const currentProject:StudioProject=p;
 const save=()=>onSave({...currentProject,files:currentProject.files.map((f,i)=>i===0?{...f,content:body}:f),updatedAt:Date.now()});
 async function runAI(task:"improve"|"grammar"|"shorten"|"summarize"){if(!body.trim()){setMessage("আগে কিছু লেখা লিখুন।");return;}setBusy(true);setMessage("AI কাজ করছে…");try{const r=await fetch("/api/ai",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({task,prompt:"মূল অর্থ, নাম, উদ্ধৃতি ও ভাষার স্বর বজায় রেখে সম্পাদনা করুন। কেবল সংশোধিত লেখা দিন।",text:body})});const d=await r.json();if(!r.ok)throw new Error(d.error||"AI অনুরোধ ব্যর্থ");setBody(d.result);setMessage(`AI সম্পাদনা সম্পন্ন। আজ বাকি ব্যবহার: ${d.remaining}`);}catch(err){setMessage(err instanceof Error?err.message:"AI ব্যর্থ হয়েছে");}finally{setBusy(false);}}
 return <><div className="section-head"><div><button className="btn-secondary" onClick={onBack}>← Dashboard</button><h2 style={{marginTop:10}}>{title}</h2></div><button className="btn-primary" onClick={save}>Save</button></div><section className="card"><label className="field">শিরোনাম<input className="input" value={currentProject.title} onChange={e=>setP({...currentProject,title:e.target.value})}/></label><div className="toolbar"><button onClick={()=>setRtl(!rtl)}>RTL / LTR</button><button onClick={()=>setBody(body+"\n\nﷺ ")}>ﷺ</button><button onClick={()=>setBody(body+"\n\nبسم الله الرحمن الرحيم\n")}>بسم الله</button><button onClick={()=>setBody(body+"\n\n## নতুন শিরোনাম\n")}>Heading</button><button onClick={()=>runAI("improve")} disabled={busy}>AI সম্পাদনা</button><button onClick={()=>runAI("grammar")} disabled={busy}>ব্যাকরণ</button><button onClick={()=>runAI("shorten")} disabled={busy}>সংক্ষিপ্ত</button></div><textarea className="doc-editor" dir={rtl?"rtl":"auto"} value={body} onChange={e=>setBody(e.target.value)} placeholder="এখানে লেখা শুরু করুন..."/><p className="muted">বাংলা • العربية • اردو • English | শব্দ: {body.trim()?body.trim().split(/\s+/).length:0}</p><div className="toolbar" style={{flexWrap:"wrap",marginTop:12}}>
 <button className="btn-secondary" onClick={()=>{const blob=new Blob([body],{type:"text/plain;charset=utf-8"});downloadBlob(blob,safeFilename(currentProject.title)+".txt")}}>Export TXT</button>
 <button className="btn-secondary" onClick={async()=>{setBusy(true);try{downloadBlob(await createDocx(currentProject.title,body),safeFilename(currentProject.title)+".docx");setMessage("DOCX ফাইল তৈরি হয়েছে")}catch{setMessage("DOCX তৈরি করা যায়নি")}finally{setBusy(false)}}}>Export DOCX</button>
 <button className="btn-secondary" onClick={async()=>{setBusy(true);try{downloadBlob(await createEpub(currentProject.title,body),safeFilename(currentProject.title)+".epub");setMessage("EPUB 3 বই তৈরি হয়েছে")}catch{setMessage("EPUB তৈরি করা যায়নি")}finally{setBusy(false)}}}>Export EPUB</button>
 <button className="btn-secondary" onClick={()=>window.print()}>Print / Save PDF</button>
 <label className="btn-secondary" style={{cursor:"pointer"}}>OCR ছবি থেকে লেখা<input hidden type="file" accept="image/*" onChange={async e=>{const file=e.target.files?.[0];if(!file)return;setBusy(true);setMessage("OCR চলছে—ভাষার ডেটা প্রথমবার ডাউনলোড হতে পারে");try{const text=await recognizeImage(file);setBody(old=>old+(old?"\n\n":"")+text);setMessage("OCR সম্পন্ন। ফলাফল সম্পাদনা করে Save করুন。")}catch(err){setMessage(err instanceof Error?err.message:"OCR ব্যর্থ হয়েছে")}finally{setBusy(false);e.currentTarget.value=""}}}/></label>
 <label className="btn-secondary" style={{cursor:"pointer"}}>Import DOCX<input hidden type="file" accept=".docx" onChange={async e=>{const file=e.target.files?.[0];if(!file)return;setBusy(true);try{const mammoth=await import("mammoth");const result=await mammoth.extractRawText({arrayBuffer:await file.arrayBuffer()});setBody(result.value);setMessage("DOCX থেকে লেখা ইমপোর্ট হয়েছে")}catch{setMessage("DOCX ইমপোর্ট ব্যর্থ হয়েছে")}finally{setBusy(false);e.currentTarget.value=""}}}/></label>
 <label className="btn-secondary" style={{cursor:"pointer"}}>Import EPUB<input hidden type="file" accept=".epub,application/epub+zip" onChange={async e=>{const file=e.target.files?.[0];if(!file)return;setBusy(true);try{const result=await readEpub(file);setP(old=>old?{...old,title:result.title||old.title}:old);setBody(result.text);setMessage("EPUB বইয়ের লেখা ইমপোর্ট হয়েছে")}catch(err){setMessage(err instanceof Error?err.message:"EPUB ইমপোর্ট ব্যর্থ হয়েছে")}finally{setBusy(false);e.currentTarget.value=""}}}/></label>
 <label className="btn-secondary" style={{cursor:"pointer"}}>Import PDF Text<input hidden type="file" accept="application/pdf,.pdf" onChange={async e=>{const input=e.currentTarget;const file=input.files?.[0];if(!file)return;setBusy(true);setMessage("PDF থেকে টেক্সট পড়া হচ্ছে…");try{const text=await extractPdfText(file);setBody(old=>old+(old?"\n\n":"")+text);setMessage("PDF টেক্সট ইমপোর্ট হয়েছে। স্ক্যান করা পৃষ্ঠায় OCR প্রয়োজন হতে পারে।")}catch(err){setMessage(err instanceof Error?err.message:"PDF পড়া যায়নি")}finally{setBusy(false);input.value=""}}}/></label>
 <label className="btn-secondary" style={{cursor:"pointer"}}>Scanned PDF OCR<input hidden type="file" accept="application/pdf,.pdf" onChange={async e=>{const input=e.currentTarget;const file=input.files?.[0];if(!file)return;setBusy(true);setMessage("PDF OCR শুরু হচ্ছে…");try{const text=await ocrPdf(file,"ben+eng+ara",(page,total)=>setMessage(`OCR চলছে: ${page}/${total} পৃষ্ঠা`));setBody(old=>old+(old?"\n\n":"")+text);setMessage("PDF OCR সম্পন্ন। লেখা যাচাই করে Save করুন।")}catch(err){setMessage(err instanceof Error?err.message:"PDF OCR ব্যর্থ হয়েছে")}finally{setBusy(false);input.value=""}}}/></label>
 </div>{busy&&<p className="muted">কাজ চলছে…</p>}{message&&<p role="status" className="muted">{message}</p>}</section></>;
}
