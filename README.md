# BharatAccess AI 2.1

A Chrome form assistant for Marathi, Hindi and English. It asks one question at a time, matches labelled documents to empty fields and gives you control over each change.

## Build the extension from this branch

Use Node.js 22 or 24. Run `npm ci` then `npm run extension` from the repository root. This copies Tesseract.js, its WebAssembly worker, three OCR models and a fictional sample into the ignored extension/vendor directory. No external OCR service or Python installation is needed. Reload the extension after rebuilding.

See [START-HERE.txt](START-HERE.txt) for installation, voice commands, privacy and limitations. **Open form copilot** launches the assistant for the current document. **Start voice** is the original audio-only mode. Run `node practice.cjs` and open [the local scholarship form](http://127.0.0.1:4178) to try it.

## How the copilot works

- The extension reads labels, autocomplete attributes, accessibility metadata and field types. It uses local character trigram similarity for unfamiliar labels. The 13 categories include names, contact details, birth date, education, income and skills. It can miss or misclassify fields.
- Click Speak for each turn. Use an answer or next, previous, repeat and stop. Marathi commands are पुढे, मागे, पुन्हा and थांब. Hindi commands are आगे, पीछे, दोहराओ and रुको. Local Marathi speech synthesis is used when available, with recorded prompts as a fallback. Browser speech services vary.
- OCR runs in an extension window. For a user image it loads English plus the selected language. Use a clear labelled document and verify every proposed value. It skips ambiguous duplicate matches and occupied controls.
- The content script sends only field metadata to the extension window. It checks each destination again before using the native value setter and dispatching input/change events. Page scripts can respond immediately. There is no auto-submit. A confirmation guard intercepts ordinary submit events on assisted forms, including Enter. It cannot control custom network requests.
- Validation uses HTML constraints and Indian mobile, PIN, date, percentage, email and amount rules. It detects format errors, not factual mistakes.

## Extension checks

Run `node --test tests/copilot-rules.test.js`. With Python Playwright and Chromium installed, run `python tests/extension.py` and `python tests/copilot.py`. The latter uses a local HTTP fixture, the actual OCR worker, page DOM and extension UI, and adapters for Chrome messaging and speech. Use CHROMIUM_PATH for a custom browser. Check real microphone permission, accent recognition, extension install and native prompts manually in desktop Chrome before a presentation.

## Separate web practice app

The web app below is a sandbox with synthetic data. It does not control external tabs.

## Run the CodeStorm demo

Install Node.js 22 or 24. On Windows double-click **demo-windows.cmd**. Alternatively run `npm ci` and then `npm run demo`. Open [localhost:4173](http://localhost:4173) in Chrome. This version needs no Python, API keys, browser extension or system Tesseract.

1. Select Scholarship and मराठी. Focus an input and click ऐका. Switch back to English and search for “yearly earnings”.
2. Select **Try sample**. Check the extracted answers, change any errors, then choose **Apply details**. An English PNG or JPEG with lines like `City: Pune` works best. Maximum 4 MB and 10 megapixels.
3. Try a score of 110, then correct it to ८३. Select **Review form**. Cancel to edit, or finish to clear all three drafts.
4. With a field selected, choose **Speak** and approve microphone use. Say one answer or one navigation command per turn. Commands include next, previous, repeat and stop, with Marathi and Hindi equivalents shown in the dialog. Stop cancels capture. Use HTTPS or localhost. Voice support and recognition quality vary by browser and language.

## What runs locally

- A character trigram nearest-neighbour model uses inverse document frequency and cosine similarity to match labels to seven supported field types. Weak or ambiguous matches are skipped. It is also a fallback in the Chrome extension. It cannot understand arbitrary forms.
- Tesseract.js runs English OCR in a browser worker using locally served model files. The demo skips duplicate labels and invalid suggestions. Always verify the preview. The web demo does not send documents or answers to the application server. Browser speech recognition may send audio to its provider after consent.
- Recorded guidance works without speech recognition. Keyboard navigation, text entry, high contrast, and visible validation remain available. The separate extension supports dictation and reviewed filling on compatible sites.

## Serverpod Cloud handoff

1. Use the [CodeStorm console link](https://serverpod.dev/to/codestorm-console) for the event trial and sign in. Follow the [official setup](https://docs.serverpod.dev/cloud/getting-started/launch). Create a fresh Serverpod project with the default web/app route at the domain root, without the optional website.
2. From this checkout run `npm ci`, `npm run build`, then `node serverpod.mjs ../your_project/your_project_server` with your actual generated server path. This stages only the seven browser assets in web/app. Use a dedicated scaffold. Do not rebuild Flutter over these assets.
3. Check that the generated server serves web/app at / and includes these assets in the deployment. From the Serverpod project run `serverpod cloud launch`. Check the project, plan and region before confirming. This repository does not contain an account or a deployed project.
4. On the public HTTPS root test the audio, worker, trained data file, Try sample, review and mobile display in a fresh browser. The .gz model must be served as a file. Verify all assets are included. Submit the working Serverpod URL only after these checks. No Python or MongoDB endpoints are needed for this demo.

## Testing

Run `node --test tests/form.test.js`. Install Python Playwright and Chromium, start the demo, then run `python tests/studio.py`. The test uses real browser OCR and simulated speech input. Run `python tests/extension.py` for recorded prompts and a simulated Chrome API. Set CHROMIUM_PATH if using an existing browser executable.

For the original local stack, run `npm test` after installing requirements and Tesseract. Run `sh check.sh` to test the classic app. The optional local AI question assistant is still available at [localhost:3000/classic.html](http://localhost:3000/classic.html) when using the full stack. That version sends scans to your local Python service.

## Run the classic practice app on Windows

Practise scholarship, college admission and job application forms in English or Marathi. Use fictional details only.

1. Install Node.js 22 or 24 and 64-bit Python 3.12.
2. For image scanning, install Tesseract OCR with English language data. You can skip this for manual entry.
3. Open the project folder and double-click [start-windows.cmd](start-windows.cmd). It installs dependencies and starts the app.
4. Open [localhost:3000/classic.html](http://localhost:3000/classic.html). Keep the terminal open while using the app.

For a quick demo, choose **Scholarship**, enter sample details and click **Review form**. If Tesseract is installed, choose **Try sample** to scan a fictional document. Check the suggested values before clicking **Apply details**.

## How it works

- **Chrome extension** uses JavaScript and 51 offline audio clips.
- **Web app** uses React, Node.js and Express.
- **Python service** uses FastAPI, Tesseract for reading images and scikit-learn for matching questions to form guidance.
