# BharatAccess AI 2.0

Practise scholarship, admission and job applications with prompts in English, Marathi or Hindi. This is a training environment. Use fictional answers only. There is no real application submission.

## Run the CodeStorm demo

Install Node.js 22 or 24. On Windows double-click **demo-windows.cmd**. Alternatively run `npm ci` and then `npm run demo`. Open [localhost:4173](http://localhost:4173) in Chrome. This version needs no Python, API keys, browser extension or system Tesseract.

1. Select Scholarship and मराठी. Focus an input and click ऐका. Switch back to English and search for “yearly earnings”.
2. Select **Try sample**. Check the extracted answers, change any errors, then choose **Apply details**. An English PNG or JPEG with lines like `City: Pune` works best. Maximum 4 MB and 10 megapixels.
3. Try a score of 110, then correct it to ८३. Select **Review form**. Cancel to edit, or finish to clear all three drafts.
4. With a field selected, choose **Speak** and approve microphone use. Say one answer or one navigation command per turn. Commands include next, previous, repeat and stop, with Marathi and Hindi equivalents shown in the dialog. Stop cancels capture. Use HTTPS or localhost. Voice support and recognition quality vary by browser and language.

## What runs locally

- A character trigram nearest-neighbour model uses inverse document frequency and cosine similarity to match labels to seven supported field types. Weak or ambiguous matches are skipped. It is also a fallback in the Chrome extension. It cannot understand arbitrary forms.
- Tesseract.js runs English OCR in a browser worker using locally served model files. The demo skips duplicate labels and invalid suggestions. Always verify the preview. The web demo does not send documents or answers to the application server. Browser speech recognition may send audio to its provider after consent.
- Recorded guidance works without speech recognition. Keyboard navigation, text entry, high contrast, and visible validation remain available. Dictation and autofill are limited to the practice app. The extension only provides guidance.

## Serverpod Cloud handoff

1. Use the [CodeStorm console link](https://serverpod.dev/to/codestorm-console) for the event trial and sign in. Follow the [official setup](https://docs.serverpod.dev/cloud/getting-started/launch). Create a fresh Serverpod project with the default web/app route at the domain root, without the optional website.
2. From this checkout run `npm ci`, `npm run build`, then `node serverpod.mjs ../your_project/your_project_server` with your actual generated server path. This stages only the seven browser assets in web/app. Use a dedicated scaffold. Do not rebuild Flutter over these assets.
3. Check that the generated server serves web/app at / and includes these assets in the deployment. From the Serverpod project run `serverpod cloud launch`. Check the project, plan and region before confirming. This repository does not contain an account or a deployed project.
4. On the public HTTPS root test the audio, worker, trained data file, Try sample, review and mobile display in a fresh browser. The .gz model must be served as a file. Verify all assets are included. Submit the working Serverpod URL only after these checks. No Python or MongoDB endpoints are needed for this demo.

## Testing

Run `node --test tests/form.test.js`. Install Python Playwright and Chromium, start the demo, then run `python tests/studio.py`. The test uses real browser OCR and simulated speech input. Run `python tests/extension.py` for recorded prompts and a simulated Chrome API. Set CHROMIUM_PATH if using an existing browser executable.

For the original local stack, run `npm test` after installing requirements and Tesseract. Run `sh check.sh` to test the classic app. The optional local AI question assistant is still available at [localhost:3000/classic.html](http://localhost:3000/classic.html) when using the full stack. That version sends scans to your local Python service.

## Use the Chrome extension

The extension works on its own and plays offline instructions in **मराठी, हिन्दी and English**.

1. On GitHub, select **Code → Download ZIP** and extract it. If you already cloned the project, use your existing folder.
2. Open `chrome://extensions` in Chrome and turn on **Developer mode**.
3. Click **Load unpacked** and select the [extension](extension/) folder containing `manifest.json`.
4. Choose your language, test the sound and save.
5. Open a form, click the extension icon and select **Start voice**. Click a field to hear what to enter.

Use **Repeat** to hear the instruction again or **Stop voice** to pause guidance. To start automatically on a website, select **Auto-start on this site** and allow access.

The extension uses field labels to choose a recorded instruction. It does not read your answers aloud or submit the form. Some custom or embedded fields may not work.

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
