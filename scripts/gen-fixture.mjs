// Usage: node scripts/gen-fixture.mjs [count=12000] [out=big-fixture.txt]
// Generates a large Tibetan Document (blank-line separated Segments) for manual testing.
import { writeFileSync } from 'node:fs'
const n = Number(process.argv[2] ?? 12000)
const out = process.argv[3] ?? 'big-fixture.txt'
const syl = ['བཀྲ', 'ཤིས', 'བདེ', 'ལེགས', 'ཁྱེད', 'ཀྱི', 'མིང', 'ལ', 'ཅི', 'ཟེར', 'ང', 'ཚོ', 'བོད', 'པ', 'ཡིན', 'སངས', 'རྒྱས', 'ཆོས', 'དང', 'ཚོགས', 'མཆོག']
const segs = []
for (let i = 0; i < n; i++) {
  const len = 3 + ((i * 7) % 40) // varied card heights
  const words = []
  for (let j = 0; j < len; j++) words.push(syl[(i * 31 + j * 17) % syl.length])
  segs.push(words.join('་') + '།' + (i % 9 === 0 ? '\n' + words.slice(0, 6).join('་') + '།' : ''))
}
writeFileSync(out, segs.join('\n\n') + '\n')
console.log(`wrote ${n} Segments to ${out}`)
