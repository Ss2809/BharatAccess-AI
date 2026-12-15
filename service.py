"""Local inference only. Receives synthetic practice documents from Express."""
import httpx
import io
import re
import subprocess
import os
from PIL import Image, ImageOps
from fastapi import FastAPI, HTTPException, Body
from pydantic import BaseModel, Field
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression

app = FastAPI(docs_url=None, redoc_url=None)
aliases = {
    'name': 'full name|student name|applicant name|name|पूर्ण नाव|नाव',
    'email': 'email address|email|e-mail|ईमेल',
    'city': 'city|town|शहर',
    'course': 'course|degree|program|अभ्यासक्रम',
    'income': 'annual income|family income|income|वार्षिक उत्पन्न',
    'score': 'marks|percentage|score|टक्केवारी',
    'skill': 'skills|skill|कौशल्य',
}
samples = {
    'scholarship': 'scholarship|apply for scholarship|शिष्यवृत्ती|मला शिष्यवृत्तीचा अर्ज भरायचा आहे|स्कॉलरशिप|scholarship form bharaycha|financial aid',
    'admission': 'college admission|admission|college application|प्रवेश|महाविद्यालयीन प्रवेश|अॅडमिशन|college pravesh',
    'job': 'job|job application|apply for work|नोकरी|नोकरीचा अर्ज|जॉब|internship|nokri',
}
pairs = [(q, label) for label, questions in samples.items() for q in questions.split('|')]
vector = TfidfVectorizer(analyzer='char_wb', ngram_range=(2, 5))
features = vector.fit_transform([q for q, _ in pairs])
classifier = LogisticRegression(C=12).fit(features, [label for _, label in pairs])


class Query(BaseModel):
    text: str = Field(min_length=1, max_length=300)
    guide: list[str] = Field(max_length=12)
    answers: list[str] = Field(default_factory=list, max_length=12)
    language: str = "English"


def explain(question, evidence, language):
    """Optional local retrieval-augmented generation, with extractive fallback."""
    model = os.getenv('OLLAMA_MODEL')
    if not model:
        return None
    try:
        response = httpx.post('http://127.0.0.1:11434/api/generate', timeout=12, json={
            'model': model, 'stream': False,
            'system': 'Explain this practice instruction in one sentence in ' + language +
                      '. Use only the evidence. Never request personal data or invent eligibility rules.',
            'prompt': f'Evidence: {evidence}\nQuestion: {question}',
            'options': {'temperature': 0, 'num_predict': 100}
        })
        response.raise_for_status()
        return response.json()['response'].strip()[:500]
    except (httpx.HTTPError, ValueError, KeyError, AttributeError, TypeError):
        return None



@app.post('/guide')
def guide(q: Query):
    x = vector.transform([q.text])
    match = (features @ x.T).toarray().max()
    intent = classifier.predict(x)[0] if match >= 0.35 else None
    index = TfidfVectorizer(analyzer='char_wb', ngram_range=(2, 4)).fit_transform(q.guide + [q.text])
    scores = (index[:-1] @ index[-1].T).toarray().ravel()
    passage = int(scores.argmax()) if scores.size and scores.max() >= .12 else None
    generated = None
    if passage is not None and passage < len(q.answers):
        generated = explain(q.text, q.answers[passage], q.language)
    return dict(intent=intent, passage=passage, generated=generated)


def extract(text):
    fields = {}
    for line in text.splitlines():
        for key, pattern in aliases.items():
            m = re.fullmatch(r'\s*(?:' + pattern + r')\s*[:=–-]\s*(.{1,100})', line, re.I)
            if m:
                fields[key] = m[1].strip()
    return fields


@app.post('/scan')
def scan(data: bytes = Body(media_type='application/octet-stream')):
    try:
        image = Image.open(io.BytesIO(data), formats=['PNG', 'JPEG'])
        if image.width * image.height > 10000000:
            raise ValueError()
        image = ImageOps.grayscale(ImageOps.exif_transpose(image))
        buf = io.BytesIO()
        image.save(buf, format='PNG')
    except (OSError, ValueError, Image.DecompressionBombError):
        raise HTTPException(400, 'Invalid image')
    try:
        result = subprocess.run(['tesseract', 'stdin', 'stdout', '-l', os.getenv('OCR_LANG', 'eng'), '--psm', '6'],
                                input=buf.getvalue(), capture_output=True, timeout=20, check=True)
    except (OSError, subprocess.SubprocessError):
        raise HTTPException(503, 'OCR unavailable')
    return extract(result.stdout.decode())
