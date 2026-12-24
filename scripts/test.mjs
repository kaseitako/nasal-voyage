import {build} from 'esbuild'
import {mkdir} from 'node:fs/promises'
await mkdir('scratch',{recursive:true})
await build({entryPoints:['scripts/routes.test.js'],bundle:true,platform:'node',format:'esm',loader:{'.gz':'base64'},outfile:'scratch/routes.test.mjs'})
await import('../scratch/routes.test.mjs')
