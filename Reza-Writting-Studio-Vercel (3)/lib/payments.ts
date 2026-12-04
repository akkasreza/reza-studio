import {prisma} from '@/lib/prisma';
const base=()=>process.env.SSLCOMMERZ_IS_LIVE==='true'?'https://securepay.sslcommerz.com':'https://sandbox.sslcommerz.com';
export async function startSslCommerz(user:{id:string;email:string;name:string|null},origin:string,phone:string){
 if(!/^(?:\+?88)?01[3-9]\d{8}$/.test(phone))throw new Error('বাংলাদেশের বৈধ মোবাইল নম্বর দিন');
 const storeId=process.env.SSLCOMMERZ_STORE_ID,storePass=process.env.SSLCOMMERZ_STORE_PASSWORD;
 if(!storeId||!storePass)throw new Error('SSLCommerz credentials are missing');
 const amount=Number(process.env.PRO_MONTHLY_PRICE_BDT||'499');if(!Number.isFinite(amount)||amount<1)throw new Error('Invalid PRO price');
 const tranId=`RZ-${user.id.slice(0,10)}-${crypto.randomUUID()}`;
 const sub=await prisma.subscription.create({data:{userId:user.id,transactionId:tranId,amount:Math.round(amount*100),currency:'BDT',status:'PENDING'}});
 const form=new URLSearchParams({store_id:storeId,store_passwd:storePass,total_amount:String(amount),currency:'BDT',tran_id:tranId,success_url:`${origin}/api/payments/sslcommerz/callback`,fail_url:`${origin}/api/payments/sslcommerz/callback`,cancel_url:`${origin}/api/payments/sslcommerz/callback`,ipn_url:`${origin}/api/payments/sslcommerz/ipn`,cus_name:user.name||user.email,cus_email:user.email,cus_add1:'Bangladesh',cus_city:'Dhaka',cus_postcode:'1000',cus_country:'Bangladesh',cus_phone:phone.replace(/^\+?88/,''),shipping_method:'NO',product_name:'Reza Studio PRO Monthly',product_category:'Software subscription',product_profile:'non-physical-goods',value_a:sub.id});
 const response=await fetch(`${base()}/gwprocess/v4/api.php`,{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:form});
 const data=await response.json() as {status?:string;GatewayPageURL?:string;failedreason?:string};
 if(data.status!=='SUCCESS'||!data.GatewayPageURL){await prisma.subscription.update({where:{id:sub.id},data:{status:'FAILED'}});throw new Error(data.failedreason||'Payment session could not be created');}
 return {url:data.GatewayPageURL,subscriptionId:sub.id};
}
export async function validateSslTransaction(payload:Record<string,string>){
 const storeId=process.env.SSLCOMMERZ_STORE_ID,storePass=process.env.SSLCOMMERZ_STORE_PASSWORD;if(!storeId||!storePass)throw new Error('Payment credentials missing');
 const valId=payload.val_id;if(!valId)throw new Error('Missing validation id');
 const url=new URL(`${base()}/validator/api/validationserverAPI.php`);url.searchParams.set('val_id',valId);url.searchParams.set('store_id',storeId);url.searchParams.set('store_passwd',storePass);url.searchParams.set('v','1');url.searchParams.set('format','json');
 const r=await fetch(url,{cache:'no-store'});if(!r.ok)throw new Error('Payment validation request failed');return await r.json() as {status?:string;tran_id?:string;amount?:string;currency?:string;bank_tran_id?:string;[key:string]:unknown};
}
export async function activateSubscription(tranId:string,validated:{status?:string;amount?:string;currency?:string;bank_tran_id?:string}){
 const row=await prisma.subscription.findUnique({where:{transactionId:tranId}});if(!row)throw new Error('Unknown transaction');
 if(row.status==='ACTIVE')return;
 if(!['VALID','VALIDATED'].includes(validated.status||''))throw new Error('Payment not validated');
 if(Math.round(Number(validated.amount)*100)!==row.amount||validated.currency!==row.currency)throw new Error('Payment amount/currency mismatch');
 const now=new Date();const current=await prisma.subscription.findFirst({where:{userId:row.userId,status:'ACTIVE',endsAt:{gt:now}},orderBy:{endsAt:'desc'}});const starts=current?.endsAt&&current.endsAt>now?current.endsAt:now;const ends=new Date(starts);ends.setDate(ends.getDate()+30);
 await prisma.$transaction([prisma.subscription.update({where:{id:row.id},data:{status:'ACTIVE',startsAt:starts,endsAt:ends,transactionId:tranId}}),prisma.user.update({where:{id:row.userId},data:{plan:'PRO'}}),prisma.auditLog.create({data:{actorId:row.userId,action:'SUBSCRIPTION_ACTIVATED',targetId:row.id}})]);
}
