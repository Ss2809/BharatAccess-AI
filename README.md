# BharatAccess AI

BharatAccess AI helps people understand online forms in their preferred language. For example, when you select **Full name**, the Chrome extension can say “इथे तुमचे पूर्ण नाव टाका.”

## Use the Chrome extension

The extension works on its own and plays offline instructions in **मराठी, हिन्दी and English**.

1. On GitHub, select **Code → Download ZIP** and extract it. If you already cloned the project, use your existing folder.
2. Open `chrome://extensions` in Chrome and turn on **Developer mode**.
3. Click **Load unpacked** and select the [extension](extension/) folder containing `manifest.json`.
4. Choose your language, test the sound and save.
5. Open a form, click the extension icon and select **Start voice**. Click a field to hear what to enter.

Use **Repeat** to hear the instruction again or **Stop voice** to pause guidance. To start automatically on a website, select **Auto-start on this site** and allow access.

The extension uses field labels to choose a recorded instruction. It does not read your answers aloud or submit the form. Some custom or embedded fields may not work.

## Run the practice app on Windows

Practise scholarship, college admission and job application forms in English or Marathi. Use fictional details only.

1. Install Node.js 22 or 24 and 64-bit Python 3.12.
2. For image scanning, install Tesseract OCR with English language data. You can skip this for manual entry.
3. Open the project folder and double-click [start-windows.cmd](start-windows.cmd). It installs dependencies and starts the app.
4. Open [localhost:3000](http://localhost:3000). Keep the terminal open while using the app.

For a quick demo, choose **Scholarship**, enter sample details and click **Review form**. If Tesseract is installed, choose **Try sample** to scan a fictional document. Check the suggested values before clicking **Apply details**.

## How it works

- **Chrome extension** uses JavaScript and 51 offline audio clips.
- **Web app** uses React, Node.js and Express.
- **Python service** uses FastAPI, Tesseract for reading images and scikit-learn for matching questions to form guidance.
