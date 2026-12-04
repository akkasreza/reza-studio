export type StudioFile = { id: string; name: string; type: "html"|"css"|"js"|"txt"; content: string };
export type StudioProject = {
  id: string; title: string; kind: "html"|"book"|"document"; files: StudioFile[];
  favorite: boolean; updatedAt: number;
};
export const starterFiles = (): StudioFile[] => [
  { id: crypto.randomUUID(), name: "index.html", type: "html", content: `<!doctype html>
<html lang="bn">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>আমার ওয়েবসাইট</title><link rel="stylesheet" href="style.css"></head>
<body><main class="card"><span class="eyebrow">REZA WRITTING STUDIO</span><h1>স্বাগতম!</h1><p>এখানে আপনার HTML লেখা শুরু করুন। Visual Edit চালু করে সরাসরি প্রিভিউতেও লেখা বদলাতে পারবেন।</p><button onclick="document.querySelector('p').textContent='আপনার পরিবর্তন সফল হয়েছে!'">পরীক্ষা করুন</button></main><script src="script.js"></script></body></html>` },
  { id: crypto.randomUUID(), name: "style.css", type: "css", content: `*{box-sizing:border-box}body{margin:0;min-height:100vh;display:grid;place-items:center;background:#f4f6fa;font-family:Arial,sans-serif;color:#172c50}.card{max-width:620px;margin:24px;padding:40px;background:white;border-radius:24px;box-shadow:0 16px 50px #123b7818}.eyebrow{color:#174daa;font-weight:700;letter-spacing:.12em;font-size:12px}h1{font-size:clamp(32px,7vw,54px);margin:14px 0}p{line-height:1.8;color:#52627a}button{border:0;border-radius:12px;background:#ffc928;padding:13px 22px;font-weight:700;color:#172c50;cursor:pointer}` },
  { id: crypto.randomUUID(), name: "script.js", type: "js", content: `console.log("Reza Studio preview ready");` }
];
