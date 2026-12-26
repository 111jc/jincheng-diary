import {build} from 'esbuild';
import {readFile,writeFile} from 'node:fs/promises';
const read=p=>readFile(p,'utf8');
const testing=process.argv.includes('--test');
const {outputFiles:[out]}=await build({
  define:{TEST_MODE:String(testing)}, entryPoints:['main.js'], format:'iife',
  target:['chrome108','safari16','firefox110'],
  loader:{'.png':'dataurl','.jpg':'dataurl','.webp':'dataurl'},
  charset:'utf8',write:false,minify:!testing,bundle:true,legalComments:'none'
});
const [template,style,...list]=await Promise.all([
  read('shell.html'),read('style.css'),
  ...['three','lucide','@dgreenheck/ez-tree'].map(n=>read('node_modules/'+n+'/LICENSE'))
]);
list.push(
  await read('LICENSE'),
  'CC0 / Poly Haven: asphalt_02, pavement_02, kloofendal_48d_partly_cloudy_puresky and bark_brown_02. https://polyhaven.com/license',
  'Foliage and grass from EZ-Tree. https://github.com/dgreenheck/ez-tree',
  'Additional CC0 Poly Haven surfaces: pavement_04, grey_tiles, concrete_wall_007, exterior_wall_cladding_03, dark_wooden_planks, wood_table_001, urban_street_01.',
  'MakeHuman system assets: adult character heads, skin, hair, brows, clothing and footwear. CC0. https://static.makehumancommunity.org/assets/assetpacks/makehuman_system_assets.html',
  'Facial contours sampled from MakeHuman MPFB HM08 and adult macro targets. CC0. https://github.com/makehumancommunity/mpfb2'
);
const file=testing?'test.html':'index.html';
const result=template.replace('/*STYLE*/',()=>style)
  .replace('/*CREDIT*/',()=>list.join('\n\n').replaceAll('--','—'))
  .replace('/*JS*/',()=>out.text.replace(/<\/script/gi,'<\\/script'));
await writeFile(file,result);
console.log('Built '+file+' · '+(Buffer.byteLength(result)/1048576).toFixed(2)+' MB');

