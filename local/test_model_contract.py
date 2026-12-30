import unittest,json,io
from unittest.mock import patch
import knowledge
class Contract(unittest.TestCase):
    def invoke(self,values,phrases):
        rows=[dict(text=s) for s in phrases]
        def mock(req,timeout):
            body=json.loads(req.data)
            self.assertEqual(req.full_url,'http://127.0.0.1:11434/api/generate')
            self.assertFalse(body['think'])
            self.assertNotIn('guidance',json.loads(body['prompt']))
            return io.BytesIO(json.dumps(dict(response=json.dumps(values))).encode())
        with patch('urllib.request.urlopen',side_effect=mock):knowledge.assess(rows)
        return rows
    def test_negation(self):
        self.assertNotIn('signal',self.invoke({'line_0':'benign_or_uncertain'},['Never pay callers'])[0])
    def test_exact(self):
        text='ఇప్పుడే రెండు లక్షలు పంపించండి.'
        r=self.invoke({'line_0':'payment_demand'},[text])[0]
        self.assertEqual((r['signal'],r['text']),(4,text))
    def test_multi(self):
        result=self.invoke({'line_1':'arrest_threat','line_0':'official_claim'},['Police here','Threat of arrest'])
        self.assertEqual([r['signal'] for r in result],[0,3])
        self.assertIn('PIB',result[1]['refs'])
    def test_malformed(self):
        for r in [{},{'line_0':False},{'line_0':'unknown'},{'line_2':'payment_demand'},{'events':[]}]:
            with self.assertRaises(ValueError):self.invoke(r,['hello'])
    def test_no_override(self):
        r=self.invoke({'line_0':'arrest_threat'},['Never send money'])[0]
        self.assertEqual(r['signal'],3)
if __name__=='__main__':unittest.main()
