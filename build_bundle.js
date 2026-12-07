// Genera UCI_Occidente_3D_Avatares_v7_Abrir.html (un solo archivo) a partir de app/index.html
// Uso: node build_bundle.js
const fs=require('fs'),path=require('path');const dir=path.join(__dirname,'app');
let html=fs.readFileSync(path.join(dir,'index.html'),'utf8');
const icon='data:image/png;base64,'+fs.readFileSync(path.join(dir,'icons','icon-192.png')).toString('base64');
html=html.replace(/\s*<link rel="manifest"[^>]*>/,'').replace(/href="\.\/icons\/[^"]+"/g,'href="'+icon+'"');
html=html.replace(/<link rel="stylesheet" href="\.\/([^"]+)"\s*\/>/g,(_,f)=>`\n<style>\n${fs.readFileSync(path.join(dir,f),'utf8')}\n</style>\n`);
html=html.replace(/<script src="\.\/([^"]+)"><\/script>/g,(_,f)=>`<script>\n${fs.readFileSync(path.join(dir,f),'utf8').replace(/<\/script/gi,'<\/script')}\n</script>`);
// Módulo Torre de gestión: su página completa (con CSS y JS adentro) va en base64 y se abre en el marco con srcdoc.
const td=path.join(dir,'torre');let torre=fs.readFileSync(path.join(td,'index.html'),'utf8');
torre=torre.replace(/<link rel="stylesheet" href="\.\/([^"]+)">/g,(_,f)=>`<style>\n${fs.readFileSync(path.join(td,f),'utf8')}\n</style>`)
  .replace(/<script src="\.\/([^"]+)"><\/script>/g,(_,f)=>`<script>\n${fs.readFileSync(path.join(td,f),'utf8')}\n</script>`);
html=html.replace('</body>',`<script type="text/plain" id="torreInline">${Buffer.from(torre,'utf8').toString('base64')}</script>\n</body>`);
fs.writeFileSync(path.join(__dirname,'UCI_Occidente_3D_Avatares_v7_Abrir.html'),html);console.log('Bundle generado:',html.length,'bytes');
