import { NextResponse } from 'next/server';
import { z } from 'zod';
import bcrypt from 'bcryptjs';
import { prisma } from '@/lib/prisma';
import {issueAuthToken} from '@/lib/tokens'; import {sendEmail} from '@/lib/email';
const schema = z.object({ name: z.string().trim().min(2).max(80), email: z.string().email().max(190).transform(v => v.toLowerCase()), password: z.string().min(10).max(128) });
export async function POST(req: Request) {
 const parsed = schema.safeParse(await req.json().catch(() => null));
 if (!parsed.success) return NextResponse.json({error:'নাম, সঠিক ইমেইল এবং কমপক্ষে ১০ অক্ষরের পাসওয়ার্ড দিন।'},{status:400});
 try {
  const passwordHash = await bcrypt.hash(parsed.data.password,12);
  const bootstrapAdmin = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const user = await prisma.user.create({data:{name:parsed.data.name,email:parsed.data.email,passwordHash,role:bootstrapAdmin && parsed.data.email===bootstrapAdmin?'ADMIN':'USER'},select:{id:true,name:true,email:true,role:true,plan:true}});
  const token=await issueAuthToken(user.id,'VERIFY_EMAIL'); const verifyUrl=`${process.env.AUTH_URL||new URL(req.url).origin}/api/auth/verify?token=${token}`; await sendEmail(user.email,'Verify your Reza Studio account',`<p>Verify your email: <a href=\"${verifyUrl}\">Verify account</a></p>`); await prisma.auditLog.create({data:{actorId:user.id,action:'USER_REGISTERED'} });
  return NextResponse.json({message:'অ্যাকাউন্ট তৈরি হয়েছে। ইমেইল থেকে যাচাই করে লগইন করুন।'},{status:201});
 } catch(error) {
  if(error && typeof error==='object' && 'code' in error && error.code==='P2002') return NextResponse.json({error:'এই ইমেইল দিয়ে অ্যাকাউন্ট আছে।'},{status:409});
  return NextResponse.json({error:'অ্যাকাউন্ট তৈরি করা যায়নি। DATABASE_URL ও migration পরীক্ষা করুন।'},{status:503});
 }
}
