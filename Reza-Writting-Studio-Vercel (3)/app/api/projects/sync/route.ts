import { NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { requireSession } from '@/lib/session';

const schema = z
  .array(
    z.object({
      id: z.string().min(1).max(100),
      title: z.string().min(1).max(180),
      kind: z.enum(['html', 'book', 'document']),
      files: z
        .array(
          z.object({
            id: z.string(),
            name: z.string().max(180),
            type: z.enum(['html', 'css', 'js', 'txt']),
            content: z.string().max(2_000_000),
          })
        )
        .max(100),
      favorite: z.boolean(),
      updatedAt: z.number(),
    })
  )
  .max(100);

type ProjectRow = {
  id: string;
  title: string;
  kind: string;
  favorite: boolean;
  content: unknown;
  updatedAt: Date;
};

export async function GET() {
  const { user } = await requireSession();
  if (!user) {
    return NextResponse.json({ error: 'অনুগ্রহ করে লগইন করুন।' }, { status: 401 });
  }
  try {
    const rows = await prisma.project.findMany({
      where: { ownerId: user.id, archived: false },
      orderBy: { updatedAt: 'desc' },
    });
    return NextResponse.json({
      projects: rows.map((r: ProjectRow) => ({
        ...((r.content as { files?: unknown }) || {}),
        id: r.id,
        title: r.title,
        kind: r.kind,
        favorite: r.favorite,
        updatedAt: r.updatedAt.getTime(),
      })),
    });
  } catch {
    return NextResponse.json({ error: 'Cloud database unavailable.' }, { status: 503 });
  }
}

export async function PUT(req: Request) {
  const { user } = await requireSession();
  if (!user) {
    return NextResponse.json({ error: 'অনুগ্রহ করে লগইন করুন।' }, { status: 401 });
  }
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid project payload.' }, { status: 400 });
  }
  try {
    for (const p of parsed.data) {
      const content = { files: p.files };
      const old = await prisma.project.findFirst({ where: { id: p.id, ownerId: user.id } });
      if (old && old.updatedAt.getTime() > p.updatedAt) continue;
      if (old) {
        await prisma.project.update({
          where: { id: old.id },
          data: {
            title: p.title,
            kind: p.kind,
            favorite: p.favorite,
            content,
            versions: { create: { content } },
          },
        });
      } else {
        await prisma.project.create({
          data: {
            id: p.id,
            ownerId: user.id,
            title: p.title,
            kind: p.kind,
            favorite: p.favorite,
            content,
          },
        });
      }
    }
    return NextResponse.json({ ok: true, synced: parsed.data.length });
  } catch {
    return NextResponse.json(
      { error: 'Cloud sync failed. Database migration may be missing.' },
      { status: 503 }
    );
  }
}
