import {build} from 'esbuild'
import {readFile,writeFile,mkdir} from 'node:fs/promises'
const js=await build({entryPoints:['src/main.js'], bundle:true, minify:true, format:'iife', write:false, loader:{'.gz':'base64','.jpg':'dataurl','.svg':'text','.glsl':'text'},legalComments:'inline',define:{DEBUG:process.argv.includes('--debug')?'true':'false'}})
const [html,css,license]=await Promise.all(['src/index.html','src/styles.css','node_modules/three/LICENSE'].map(n=>readFile(n,'utf8')))
const content=html.replace('/* STYLE */',()=>css).replace('/* SCRIPT */',()=>js.outputFiles[0].text.replaceAll('</script','<\\/script'))+'\n<!-- Three.js\n'+license+'-->\n'
await mkdir('dist',{recursive:true})
await writeFile('dist/index.html', content)
console.log('Nasal Voyage •',Math.round(content.length/1024),'KiB')
