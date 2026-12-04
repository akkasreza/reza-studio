import { NextResponse } from 'next/server';
import { put } from '@vercel/blob';
import { requireSession } from '@/lib/session';
const ALLOWED = new Set(['image/png','image/jpeg','image/webp','image/svg+xml','text/plain','text/html','application/pdf','application/epub+zip','application/vnd.openxmlformats-officedocument.wordprocessingml.document','application/zip']);
export async function POST(req: Request) {
 const {user}=await requireSession();if(!user)return NextResponse.json({error:'অনুগ্রহ করে লগইন করুন।'},{status:401});
 if(!process.env.BLOB_READ_WRITE_TOKEN)return NextResponse.json({error:'Blob storage is not configured.'},{status:503});
 const form=await req.formData().catch(()=>null);const file=form?.get('file');
 if(!(file instanceof File))return NextResponse.json({error:'A file is required.'},{status:400});
 if(file.size>20*1024*1024)return NextResponse.json({error:'Maximum upload size is 20 MB.'},{status:413});
 if(!ALLOWED.has(file.type))return NextResponse.json({error:'Unsupported MIME type.'},{status:415});
 try{const blob=await put(`${user.id}/${file.name.replace(/[^\p{L}\p{N}._-]/gu,'_')}`,file,{access:'private',addRandomSuffix:true});return NextResponse.json({url:blob.url,size:file.size,contentType:file.type});}
 catch{return NextResponse.json({error:'Upload failed.'},{status:502});}
}
