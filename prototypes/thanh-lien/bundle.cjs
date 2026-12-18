// node prototypes/thanh-lien/bundle.cjs
// Keep the lab usable via file://, even without the game server or npm packages.
// An import map preserves ES module bindings and cycles in the original map code.
const fs = require('node:fs');
const path = require('node:path');
const {pathToFileURL, fileURLToPath} = require('node:url');
const root = path.resolve(__dirname, '../..');
const lab = path.relative(root, __dirname).replaceAll('\\', '/');
const entry = lab+'/main.js';
const mime = {'.webp':'image/webp','.png':'image/png','.jpg':'image/jpeg','.woff2':'font/woff2'};

function inlineFile(file) {
  const type = mime[path.extname(file).toLowerCase()];
  if (!type || !file.startsWith(root+path.sep)) throw new Error('Unknown lab asset '+file);
  return 'data:'+type+';base64,'+fs.readFileSync(file).toString('base64');
}

async function modulesFor(start) {
  const modules = {};
  // Only the assets used by Tông Môn are needed. Other maps have their own
  // entry points, atlas lists, and dynamic imports.
  const {maps} = await import(pathToFileURL(path.join(root,'src/maps/index.js')));
  const {sectOverview,...assets} = maps.get('tong-mon').assets;
  for (const [id,url] of Object.entries(assets)) assets[id] = inlineFile(fileURLToPath(url));

  function visit(id) {
    const name = 'lab/'+id;
    if (Object.hasOwn(modules,name)) return name;
    if (id.startsWith('../') || !id.endsWith('.js')) throw new Error('Unexpected module '+id);
    modules[name] = '';
    if (id==='src/maps/index.js') {
      modules[name] = "export const maps=new Map([['tong-mon',{assets:"+JSON.stringify(assets)+"}]]);";
    } else if (id==='src/tower/statues.js') {
      // There is no online leaderboard or avatar to fetch in this practice area.
      // The normal empty-podium branch in tower/site-art.js renders its crystal.
      modules[name] = 'export function statueImage() {}';
    } else {
      let source = fs.readFileSync(path.join(root,id),'utf8');
      if (id==='src/maps/tong-mon/terrain.js' || id==='src/maps/tong-mon/moon-ripples.js') {
        // Browser workers do not inherit the page's import map. Both renderers
        // have a synchronous fallback when their optional preloader is absent.
        source = source.replaceAll("typeof Worker==='undefined'", 'true');
      }
      // Unused mount metadata still constructs URL objects during import.
      // Blob URLs cannot be used as bases for relative paths.
      if (id==='src/characters/mounts.js') source=source.replaceAll('import.meta.url','document.baseURI');
      // createCombat preloads the other class's dragon sprites even for a
      // sword fighter. Skip that unused preload in the offline sword lab.
      if (id==='src/effects/body-spirit-art.js')
        source=source.replace(/export function loadBodySpirits\(\) \{[\s\S]*?\n\}/,'export function loadBodySpirits() {}');
      modules[name] = source.replace(/(\b(?:from|import)\s*(?:\(\s*)?)(['"])(\.\.?\/[^'"?#]+)(?:[?#][^'"]*)?\2/g,
        (_,prefix,quote,ref) => prefix+quote+visit(path.posix.join(path.posix.dirname(id),ref))+quote);
    }
    return name;
  }
  visit(start);
  return modules;
}

async function build() {
  const modules=await modulesFor(entry);
  const serialized=JSON.stringify(modules).replaceAll('<','\\u003c');
  const bootstrap=[
    '<script>(()=>{',
    'const imports={};',
    'for(const [name,code] of Object.entries('+serialized+')) {',
    ' imports[name]=URL.createObjectURL(new Blob([code],{type:"text/javascript"}));',
    '}',
    'const map=document.createElement("script");',
    'map.type="importmap";map.textContent=JSON.stringify({imports});document.head.append(map);',
    '})();</script>',
    '<script type="module">import "lab/'+entry+'";</script>'
  ].join('\n');
  const script=/<script\s+type=["']module["']\s+src=["'](?:\.\/)?main\.js["']\s*>\s*<\/script>/;
  const html=fs.readFileSync(path.join(__dirname,'index.html'),'utf8');
  if(!script.test(html)) throw new Error('Missing module entry in index.html');
  const output=html
    .replace(/(\bsrc\s*=\s*["'])([^"']+\.(?:png|webp|jpg))(?:\?[^"']*)?(["'])/gi,
      (_,prefix,file,suffix)=>prefix+inlineFile(path.resolve(__dirname,file))+suffix)
    .replace(/url\(\s*['"]?([^'")]+\.(?:woff2|png|webp))['"]?\s*\)/gi,
      (_,file)=>'url("'+inlineFile(path.resolve(__dirname,file))+'")')
    .replace(script,()=>bootstrap);
  const target=path.join(root,'test-results/thanh-lien-combo-8-huong.html');
  fs.mkdirSync(path.dirname(target),{recursive:true});
  fs.writeFileSync(target,output);
  fs.writeFileSync(path.join(root,'test-results/thanh-lien-dau-lam-phong.html'),
    output.replace('<main>','<main data-duel>').replace('Liên chiêu Tông Môn','Đấu Lam Phong · Tông Môn'));
  fs.writeFileSync(path.join(root,'test-results/thanh-lien-dai-chien.html'),
    output.replace('<main>','<main data-masters>').replace('Liên chiêu Tông Môn','Đại chiến kiếm tu · Tông Môn'));
  console.log(path.basename(target), Object.keys(modules).length+' modules',
    (Buffer.byteLength(output)/1048576).toFixed(1)+' MiB');
}

if (require.main===module) build().catch(e=>{console.error(e);process.exitCode=1;});
module.exports={modulesFor};
