# BharatAccess AI

A bilingual practice assistant for scholarship, college admission and job applications. Switch between English and Marathi, ask for help on a field, review OCR suggestions, then complete a simulated form. No application is submitted to a third party.

## Quick start

With Docker installed, run these commands from the repository root.

```sh
docker build -t bharataccess .
docker run --rm -p 127.0.0.1:3000:3000 bharataccess
```

Open http://localhost:3000 after the Python service reports startup complete. No API key or database is required. Use fictional data only.

### Windows PowerShell without Docker

Use Node 22 or 24, Python 3.12 and Tesseract 5 with the English language pack. Make sure tesseract is on PATH. Run from the repository root.

```powershell
py -3.12 -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
$env:PYTHON = "$PWD\.venv\Scripts\python.exe"
npm ci
npm start
```

On Linux or macOS, create and activate a Python virtual environment, install requirements.txt, then run npm ci and npm start. Keep ports 3000 and 8771 free. For Marathi OCR, install mar.traineddata and set OCR_LANG to eng+mar. The Docker image includes both languages.

## Two-minute demo

1. Choose Scholarship → Try sample. The bundled fictional image goes through Tesseract. Correct the proposed name before selecting Apply details.
2. Focus annual income to see guidance. Ask “Which documents are required?” or switch to मराठी and ask “नोकरीचा अर्ज”. Switching forms clears the current entries after confirmation.
3. Review the five fields, edit any errors and finish the demo. Start again with another form.
4. Optional Chrome extension: enable Developer mode in chrome://extensions, choose Load unpacked and select the extension directory. Open the local practice site and click Next field to focus the first invalid field.

## Implementation

- React and esbuild deliver the responsive practice page. Browser speech input and read-aloud depend on installed voices, microphone permission and browser availability. Speech may be processed online by the browser vendor. Text works independently.
- Express starts a loopback FastAPI service. POST /api/scan accepts PNG or JPEG up to 4 MiB and 10 megapixels. Pillow normalises orientation, Tesseract extracts text, and labelled lines are matched against bilingual aliases. Use the layout in public/sample.png. Scans are processed in memory and the app does not persist applicant data.
- POST /api/guide uses a small scikit-learn logistic regression model trained at startup on example phrases. Character TF-IDF retrieval ranks the current form's help entries. This is a prototype with a small vocabulary. It does not establish eligibility or interpret official regulations.
- Optional local generation: on a native install, run Ollama with a downloaded model and set OLLAMA_MODEL to its name before npm start. The service sends the question and selected instruction to loopback port 11434. The original instruction remains visible. If generation fails, the retrieved instruction still works.
- Optional MONGODB_URI enables aggregate completion counters per form in bharataccess.counts. No application details are submitted to this endpoint. Set environment variables in the shell. Keep credentials outside Git.
- The Manifest V3 extension runs only on user click on the two local development origins. It does not automate live sites or submit forms.

## Tests

With the Python environment activated and Tesseract installed, run the following from the project root.

```sh
npm test
python -m pip install playwright
python -m playwright install chromium
sh check.sh
```

On Windows, run npm start in one terminal and python tests/browser.py in a second activated terminal instead of check.sh. The browser suite uses the synthetic sample. It checks all three flows, consent before filling, Marathi switching and a 360 px viewport. The generation test uses a mock endpoint.

## Scope

This is a local college prototype. Do not expose it as a public upload service. Real portal integration, verified scheme retrieval, general document layouts, custom vision training and evaluation with Marathi-speaking users remain future work.
