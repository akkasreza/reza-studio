export async function sendEmail(to:string, subject:string, html:string) {
 const key=process.env.RESEND_API_KEY; const from=process.env.EMAIL_FROM;
 if(!key || !from) throw new Error("RESEND_API_KEY and EMAIL_FROM are required to send account emails.");
 const r=await fetch("https://api.resend.com/emails",{method:"POST",headers:{Authorization:`Bearer ${key}`,"Content-Type":"application/json"},body:JSON.stringify({from,to,subject,html})});
 if(!r.ok) throw new Error(`Email provider error: ${r.status}`); return r.json();
}
