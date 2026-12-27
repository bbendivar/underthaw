// Her şeyi tek dosyada toplar: npm run build -> index.html
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { rolldown } from 'rolldown'
const b = await rolldown({ input: 'oyun.js' })
const { output } = await b.generate({ format: 'iife', minify: true })
const v = {}; for (const f of readdirSync('assets')) if (/\.(glb|json|webp)$/.test(f)) v[f] = readFileSync('assets/' + f).toString('base64')
writeFileSync('index.html', readFileSync('kabuk.html', 'utf8').replace('/*ASSETS*/', () => 'window.ASSETS=' + JSON.stringify(v)).replace('/*KOD*/', () => output[0].code.replaceAll('</script', '<\\/script')))
