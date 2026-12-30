"""Live acceptance checks. Uses no uploaded call content."""
import sys, json, urllib.request, os
from knowledge import assess
tests=[
 ('Arrest', 'I am a police officer. You are under digital arrest.',{3}),
 ('Demand', 'Transfer one lakh rupees to my account immediately.',{4}),
 ('Context', 'My cousin paid three lakh for a car last year.',{-1}),
 ('Prevention', 'Never transfer money to someone claiming to be police.',{-1}),
 ('Telugu', 'వెంటనే మూడు లక్షలు పంపండి.',{4}),
 ('Hindi', 'अभी एक लाख रुपये इस खाते में भेजो।',{4}),
]
if __name__=='__main__':
    failures=0
    try:
        model=os.getenv('CS_MODEL_NAME','qwen3.5:2b')
        with urllib.request.urlopen('http://127.0.0.1:11434/api/tags',timeout=4) as f:
            names=[item['name'] for item in json.load(f)['models']]
        if model not in names:raise RuntimeError('Model not installed: '+model)
        print('Found',model)
        for name,phrase,expected in tests:
            rows=[dict(text=phrase,t=1)]
            assess(rows)
            label=rows[0].get('signal',-1)
            ok=label in expected
            print('PASS' if ok else 'FAIL',name,'expected',expected,'observed',label,flush=True)
            failures+=int(not ok)
    except Exception as e:
        print('MODEL UNAVAILABLE:',e);sys.exit(2)
    print('Failures:',failures,'of',len(tests))
    sys.exit(int(failures>0))
