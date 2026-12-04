import { NextResponse } from "next/server";
export async function GET(){return NextResponse.json({status:"ok",app:"REZA WRITTING STUDIO",mode:"local-first",services:{databaseConfigured:Boolean(process.env.DATABASE_URL),blobConfigured:Boolean(process.env.BLOB_READ_WRITE_TOKEN),geminiConfigured:Boolean(process.env.GEMINI_API_KEY)}});}
