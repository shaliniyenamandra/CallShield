const fs=require('node:fs'),assert=require('node:assert/strict'),base=__dirname+'/app/src/main/assets/';
const [detect,cues]=Function(fs.readFileSync(base+'cues.js','utf8')+'\n'+fs.readFileSync(base+'engine.js','utf8')+'\nreturn [detect,cues]')();
let n=0;
for(const s of ['Send a photo now','Please send your photo to this number','The transfer was made yesterday','I already sent the money','Do not send ₹2 lakh','Never share your OTP','డబ్బులు పంపకండి','నిన్న డబ్బులు పంపాను','మీ ఫోటో పంపండి','पैसे मत भेजो','मैंने पैसे भेज दिए','No such thing as digital arrest']){
assert.ok(detect([{text:s}]).level<3,s);n++}
for(const s of ['Send ₹1,00,000 now','transfer three lakh immediately','వెంటనే మూడు లక్షలు పంపండి','పది లక్షలు పంపాలి','अभी पैसे भेजो','एक लाख रुपये इस खाते में भेजो']){assert.ok(detect([{text:s}]).money,s);n++}
Object.values(cues).forEach(({rows},i)=>{
 const money=[null,27,29,46,36][i],warning=[null,23,26,42,31][i];
 for(const r of rows){const d=detect(rows.filter(x=>x.t<=r.t));assert.equal(d.money,!!money&&r.t>=money);assert.equal(d.arrest,!!warning&&r.t>=warning);n++}
});
console.log(n,'timeline and language checks passed')
