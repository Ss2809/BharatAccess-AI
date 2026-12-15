import unittest
from pathlib import Path
from fastapi.testclient import TestClient
from service import app, extract

class Tests(unittest.TestCase):
    client = TestClient(app)

    def test_ocr(self):
        r = self.client.post('/scan', content=Path('public/sample.png').read_bytes(),headers={'Content-Type':'application/octet-stream'})
        self.assertEqual(r.json(), dict(name='Asha Patil', email='asha@example.org', city='Pune',course='Computer Engineering',income='180000',score='83',skill='Java and React'))

    def test_invalid(self):
        self.assertEqual(self.client.post('/scan',content=b'bad',headers={'Content-Type':'application/octet-stream'}).status_code,400)

    def test_labels(self):
        self.assertEqual(extract('शहर: पुणे\nOTP: 12345'), {'city':'पुणे'})

    def test_intent(self):
        for question, expected in [('मला शिष्यवृत्तीचा अर्ज भरायचा आहे','scholarship'),('job application','job'),('college admission','admission'),('zzzz',None)]:
            r=self.client.post('/guide',json=dict(text=question,guide=['income','city']))
            self.assertEqual(r.json()['intent'],expected)

    def test_retrieval(self):
        r=self.client.post('/guide',json=dict(text='annual income',guide=['city','annual income']))
        self.assertEqual(r.json()['passage'],1)

    def test_local_generation(self):
        from unittest.mock import patch
        with patch.dict('os.environ', {'OLLAMA_MODEL':'test'}), patch('service.httpx.post') as post:
            post.return_value.json.return_value={'response':'Use yearly income.'}
            r=self.client.post('/guide', json=dict(text='income', guide=['income','city'],answers=['annual amount','town']))
            self.assertEqual(r.json()['generated'],'Use yearly income.')
            self.assertNotIn('town',post.call_args.kwargs['json']['prompt'])
