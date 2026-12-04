import JSZip from 'jszip';
import { Document, HeadingLevel, Packer, Paragraph, TextRun } from 'docx';

function paragraphsFromText(text: string) {
  return text.replace(/\r/g, '').split('\n').map((line, index) => {
    const trimmed = line.trim();
    if (index === 0 && trimmed) return new Paragraph({ text: trimmed, heading: HeadingLevel.TITLE });
    if (/^#{1,3}\s/.test(trimmed)) {
      const level = Math.min(trimmed.match(/^#+/)?.[0].length ?? 1, 3);
      return new Paragraph({ text: trimmed.replace(/^#{1,3}\s/, ''), heading: level === 1 ? HeadingLevel.HEADING_1 : level === 2 ? HeadingLevel.HEADING_2 : HeadingLevel.HEADING_3 });
    }
    if (!trimmed) return new Paragraph({ children: [new TextRun(' ')] });
    return new Paragraph({ children: [new TextRun({ text: line, break: 0 })] });
  });
}

export async function createDocx(title: string, content: string): Promise<Blob> {
  const doc = new Document({ sections: [{ properties: {}, children: paragraphsFromText(content) }] });
  return Packer.toBlob(doc);
}

function escapeXml(value: string) {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;');
}

export async function createEpub(title: string, content: string): Promise<Blob> {
  const zip = new JSZip();
  zip.file('mimetype', 'application/epub+zip', { compression: 'STORE' });
  zip.file('META-INF/container.xml', `<?xml version="1.0" encoding="UTF-8"?><container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container"><rootfiles><rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/></rootfiles></container>`);
  const safeTitle = escapeXml(title || 'Untitled');
  const body = content.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').split(/\n{2,}/).map(p => `<p>${p.replace(/\n/g, '<br/>')}</p>`).join('\n');
  zip.file('OEBPS/content.xhtml', `<?xml version="1.0" encoding="UTF-8"?><html xmlns="http://www.w3.org/1999/xhtml" lang="bn"><head><title>${safeTitle}</title><meta charset="UTF-8"/><link rel="stylesheet" type="text/css" href="style.css"/></head><body><h1>${safeTitle}</h1>${body}</body></html>`);
  zip.file('OEBPS/style.css', 'body{font-family:serif;line-height:1.8;margin:5%;}h1{text-align:center;margin-bottom:2em;}p{white-space:normal;margin:0 0 1em;}');
  zip.file('OEBPS/nav.xhtml', `<?xml version="1.0" encoding="UTF-8"?><html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops"><head><title>Contents</title></head><body><nav epub:type="toc"><h1>Contents</h1><ol><li><a href="content.xhtml">${safeTitle}</a></li></ol></nav></body></html>`);
  zip.file('OEBPS/content.opf', `<?xml version="1.0" encoding="UTF-8"?><package xmlns="http://www.idpf.org/2007/opf" version="3.0" unique-identifier="bookid" xml:lang="bn"><metadata xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:identifier id="bookid">urn:uuid:${crypto.randomUUID()}</dc:identifier><dc:title>${safeTitle}</dc:title><dc:language>bn</dc:language><meta property="dcterms:modified">${new Date().toISOString().replace(/\.\d{3}Z$/, 'Z')}</meta></metadata><manifest><item id="content" href="content.xhtml" media-type="application/xhtml+xml"/><item id="nav" href="nav.xhtml" media-type="application/xhtml+xml" properties="nav"/><item id="css" href="style.css" media-type="text/css"/></manifest><spine><itemref idref="content"/></spine></package>`);
  return zip.generateAsync({ type: 'blob', mimeType: 'application/epub+zip' });
}

export async function readEpub(file: File): Promise<{ title: string; text: string }> {
  if (file.size > 50 * 1024 * 1024) throw new Error('EPUB ফাইল ৫০ MB-এর বেশি।');
  const zip = await JSZip.loadAsync(file);
  const container = zip.file('META-INF/container.xml');
  if (!container) throw new Error('বৈধ EPUB container পাওয়া যায়নি।');
  const containerXml = new DOMParser().parseFromString(await container.async('text'), 'application/xml');
  const opfPath = containerXml.querySelector('rootfile')?.getAttribute('full-path');
  if (!opfPath) throw new Error('EPUB package file পাওয়া যায়নি।');
  const opf = zip.file(opfPath);
  if (!opf) throw new Error('EPUB package file অনুপস্থিত।');
  const opfXml = new DOMParser().parseFromString(await opf.async('text'), 'application/xml');
  const title = opfXml.getElementsByTagNameNS('http://purl.org/dc/elements/1.1/', 'title')[0]?.textContent || file.name.replace(/\.epub$/i, '');
  const manifest = new Map<string, string>();
  opfXml.querySelectorAll('manifest > item').forEach(item => {
    const id = item.getAttribute('id'); const href = item.getAttribute('href');
    if (id && href) manifest.set(id, href);
  });
  const base = opfPath.includes('/') ? opfPath.slice(0, opfPath.lastIndexOf('/') + 1) : '';
  const chunks: string[] = [];
  for (const ref of Array.from(opfXml.querySelectorAll('spine > itemref'))) {
    const href = manifest.get(ref.getAttribute('idref') || '');
    if (!href) continue;
    const path = `${base}${decodeURIComponent(href.split('#')[0])}`;
    const item = zip.file(path);
    if (!item) continue;
    const doc = new DOMParser().parseFromString(await item.async('text'), 'application/xhtml+xml');
    const text = doc.body?.textContent || doc.documentElement.textContent || '';
    if (text.trim()) chunks.push(text.trim());
    if (chunks.join('\n\n').length > 20 * 1024 * 1024) throw new Error('EPUB টেক্সট ২০ MB-এর বেশি।');
  }
  return { title, text: chunks.join('\n\n') };
}
