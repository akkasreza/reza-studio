/** Preview HTML must only be loaded in an iframe sandbox without allow-same-origin. */
export function buildPreviewDocument(html:string,css:string[],js:string[]) {
 const styles=css.map(code=>`<style>${code.replace(/<\/style/gi,"<\\/style")}</style>`).join("\n");
 const scripts=js.map(code=>`<script>${code.replace(/<\/script/gi,"<\\/script")}</script>`).join("\n");
 const source=html.replace(/<link\b[^>]*rel=["']?stylesheet["']?[^>]*>/gi,"").replace(/<script\b[^>]*src=["'][^"']+["'][^>]*>\s*<\/script>/gi,"");
 return `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">${styles}</head><body>${source}${scripts}</body></html>`;
}
