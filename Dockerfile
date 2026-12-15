FROM node:24-bookworm-slim
RUN apt-get update && apt-get install -y --no-install-recommends python3-venv tesseract-ocr-eng tesseract-ocr-mar tesseract-ocr && rm -rf /var/lib/apt/lists/*
WORKDIR /app
RUN python3 -m venv /opt/env
ENV PATH="/opt/env/bin:$PATH" HOST=0.0.0.0 OCR_LANG=eng+mar
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY package*.json ./
RUN npm ci --omit=dev
COPY . .
RUN npm run build
USER node
EXPOSE 3000
CMD ["node","server.js"]
