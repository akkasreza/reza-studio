import { NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { requireSession } from '@/lib/session';
const schema = z.object({ prompt: z.string().min(1).max(12000), text: z.string().max(30000).default(''), task: z.enum(['improve','grammar','shorten','expand','translate','summarize','html','css','explain']).default('improve') });
export async function POST(req: Request) {
 const { user } = await requireSession(); if (!user) return NextResponse.json({error:'AI ব্যবহার করতে লগইন করুন।'},{status:401});
 const parsed=schema.safeParse(await req.json().catch(()=>null)); if(!parsed.success)return NextResponse.json({error:'Invalid request'},{status:400});
 const key=process.env.GEMINI_API_KEY;if(!key)return NextResponse.json({error:'GEMINI_API_KEY is not configured. Add it to Vercel Environment Variables.'},{status:503});
 const day=new Date().toISOString().slice(0,10);const limit=user.role==='ADMIN'?1000:user.plan==='PRO'?100:10;
 try {
  await prisma.aiUsage.upsert({where:{userId_day:{userId:user.id,day}},create:{userId:user.id,day,count:0},update:{}});
  const reservation=await prisma.aiUsage.updateMany({where:{userId:user.id,day,count:{lt:limit}},data:{count:{increment:1}}});
  if(reservation.count===0)return NextResponse.json({error:`আজকের AI সীমা শেষ (${limit} বার)।`},{status:429});
  const {prompt,text,task}=parsed.data;const instruction=`Task: ${task}. User instruction: ${prompt}\n\nContent:\n${text}\n\nReturn only the proposed result. Do not claim to have modified the original file.`;
  const model=process.env.GEMINI_MODEL||'gemini-2.5-flash';
  const response=await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(key)}`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({contents:[{parts:[{text:instruction}]}],generationConfig:{temperature:0.4}}),signal:AbortSignal.timeout(45000)});
  const data=await response.json();if(!response.ok)return NextResponse.json({error:data?.error?.message||'AI provider request failed'},{status:response.status});
  const result=data?.candidates?.[0]?.content?.parts?.map((p:{text?:string})=>p.text||'').join('')||'';if(!result)return NextResponse.json({error:'AI provider returned an empty result'},{status:502});
  const latest=await prisma.aiUsage.findUnique({where:{userId_day:{userId:user.id,day}}});return NextResponse.json({result,remaining:Math.max(0,limit-(latest?.count??limit))});
 } catch{return NextResponse.json({error:'AI request failed. Check database and provider configuration.'},{status:502});}
}
