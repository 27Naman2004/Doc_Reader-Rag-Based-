# DocuChat – Simple RAG-Based PDF Chatbot

DocuChat is a lightweight full-stack AI web application that lets you upload a PDF document and ask questions about it in plain English. Instead of reading through dozens of pages manually, you get instant, accurate answers grounded directly in your document.

---

## Problem Statement

Long PDFs—such as resumes, lecture notes, company policies, contracts, and manuals—are tedious to search through. Traditional `Ctrl + F` only matches exact keywords and misses context or paraphrased questions. On the other hand, general AI chatbots like ChatGPT or Gemini don't have access to your private files unless you manually copy-paste text every time, which quickly hits token limits.

**DocuChat solves this using Retrieval-Augmented Generation (RAG):** it extracts text from your PDF, stores its meaning as vector embeddings in MongoDB Atlas, finds only the most relevant paragraphs for your question, and asks Gemini to answer strictly from that context.

---

## Why Use DocuChat? (Positives)

- **Answers Grounded in Your PDF**: Reduces AI hallucinations by instructing Gemini to answer only from the retrieved document chunks—and to say *"I couldn't find that"* when the answer isn't there.
- **Transparent Context**: Every answer includes an expandable **"Retrieved context"** section so you can verify *which* part of the PDF the answer came from.
- **Semantic Search (Meaning, Not Just Keywords)**: Asking *"What is my notice period?"* still finds sections written as *"resignation timeline"* because embeddings capture meaning.
- **Simple & Clean Architecture**: Built with standard Java 21, Spring Boot, Spring AI, MongoDB Atlas, and React—no heavy microservices or extra vector DB servers needed.
- **Free-Tier Friendly**: Runs on MongoDB Atlas M0 (Free), Google AI Studio (Free Tier), Render, and Vercel.

---

## Where Can We Integrate This?

This same RAG pattern can be plugged into many real-world applications:

1. **HR & Recruitment Portals**: Upload resumes/CVs and quickly ask *"Does this candidate have Spring Boot and MongoDB experience?"*
2. **Customer Support & Helpdesks**: Index product manuals or FAQ PDFs so support agents (or customers) get instant answers.
3. **Education & Student Study Tools**: Upload lecture notes or textbooks and ask for summaries, key definitions, or exam revision points.
4. **Internal Company Knowledge Base**: Let employees query HR policies, onboarding guides, or SOP documents in seconds.
5. **Legal & Compliance Review**: Quickly extract clauses, deadlines, or obligations from long agreements.

---

## Architecture

```mermaid
flowchart LR
    UI["React + Vite + Tailwind UI"] -->|HTTP REST| API["Spring Boot + Spring AI (Java 21)"]
    API -->|1. Extract & Chunk PDF| PDF["PagePdfDocumentReader + TokenTextSplitter"]
    API -->|2. Generate Embeddings| EMB["Gemini Embedding (gemini-embedding-001)"]
    API -->|3. Store & Vector Search| DB["MongoDB Atlas Vector Search (768-dim)"]
    API -->|4. Context + Question| LLM["Gemini Chat (gemini-3.5-flash-lite)"]
```

### How RAG Works in 2 Phases
1. **Ingestion (Upload PDF)**:
   - Backend reads the PDF page by page (`PagePdfDocumentReader`).
   - Splits text into smaller chunks (`TokenTextSplitter`).
   - Sends chunks in batches to Gemini (`gemini-embedding-001`) to generate `768`-dimensional vectors.
   - Stores `{ content, metadata, embedding }` in MongoDB Atlas (`docuchat_db.vector_store`).
2. **Retrieval & Generation (Ask Question)**:
   - User's question is converted into a vector.
   - MongoDB Atlas Vector Search (`vector_index`) finds the top 4 most similar chunks using cosine similarity.
   - Those 4 chunks + the question are sent to Gemini (`gemini-3.5-flash-lite`).
   - Gemini returns a clear answer along with the matching context snippets.

---

## Tech Stack

- **Backend**: Java 21, Spring Boot `3.4.5`, Spring AI `1.1.8`
- **AI Models**: Google Gemini (`gemini-3.5-flash-lite` for chat, `gemini-embedding-001` for 768-dim embeddings)
- **Database**: MongoDB Atlas with Vector Search
- **Frontend**: React `19`, Vite `6`, Tailwind CSS `4`
- **Deployment**: Docker + Render (Backend), Vercel (Frontend)

---

## Project Structure

```text
Work Assing/
├── backend/
│   ├── Dockerfile
│   ├── pom.xml
│   └── src/main/
│       ├── java/com/docuchat/
│       │   ├── DocuchatApplication.java
│       │   ├── config/
│       │   │   ├── CorsConfig.java
│       │   │   └── GlobalExceptionHandler.java
│       │   ├── controller/
│       │   │   ├── ChatController.java
│       │   │   ├── DocumentController.java
│       │   │   └── HealthController.java
│       │   ├── dto/
│       │   │   ├── ChatRequest.java
│       │   │   ├── ChatResponse.java
│       │   │   └── UploadResponse.java
│       │   └── service/
│       │       ├── ChatService.java
│       │       └── PdfIngestionService.java
│       └── resources/
│           └── application.properties
└── frontend/
    ├── package.json
    ├── vite.config.js
    └── src/
        ├── App.jsx
        └── main.jsx
```

---

## Quick Start (Run Locally on Windows)

### 1. Prerequisites
- **Java 21** (`java -version`)
- **Maven** (`mvn -version`)
- **Node.js 18+** (`node -v`)
- **Google AI Studio API Key** (from https://aistudio.google.com/app/apikey)
- **MongoDB Atlas Free Cluster** with database `docuchat_db`, collection `vector_store`, and an **Active** Vector Search index named `vector_index`:
  ```json
  {
    "fields": [
      {
        "type": "vector",
        "path": "embedding",
        "numDimensions": 768,
        "similarity": "cosine"
      }
    ]
  }
  ```

### 2. Run the Backend
```cmd
cd backend
set GEMINI_API_KEY=your_gemini_api_key
set MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/?retryWrites=true&w=majority
mvn spring-boot:run
```
Backend runs at `http://localhost:8080`.

### 3. Run the Frontend
```cmd
cd frontend
npm install
npm run dev
```
Open **`http://localhost:5173`** in your browser.

---

## API Testing Documentation

### 1. Health Check
```cmd
curl http://localhost:8080/api/health
```
**Response:**
```json
{
  "app": "DocuChat",
  "status": "UP"
}
```

### 2. Upload PDF
```cmd
curl -X POST http://localhost:8080/api/documents/upload -F "file=@sample.pdf"
```
**Response:**
```json
{
  "filename": "sample.pdf",
  "chunksStored": 2,
  "message": "PDF processed and stored successfully."
}
```

### 3. Ask a Question
```cmd
curl -X POST http://localhost:8080/api/chat ^
  -H "Content-Type: application/json" ^
  -d "{\"question\":\"Summarize this document\",\"filename\":\"sample.pdf\"}"
```
**Response:**
```json
{
  "answer": "Here is a summary based on your document...",
  "sources": [
    "Chunk preview text..."
  ]
}
```

---

## Limitations & Future Improvements

- **Text-Based PDFs Only**: Uses `PagePdfDocumentReader` (Apache PDFBox), so scanned image PDFs without selectable text cannot be read unless OCR (e.g., Tesseract) is added.
- **Gemini Free Tier Rate Limits**: Large PDFs (>40 chunks) are processed in batches with pauses to stay under the Free Tier embedding limit (100 requests/minute).
- **Single Shared Collection**: All uploaded PDFs share `vector_store` without per-user isolation or authentication.
- **No Persistent Chat History**: Chat messages live in React state and reset on page refresh.

**Future Enhancements:** Add user authentication, per-document filtering/deletion, streaming responses (SSE), and OCR support for scanned PDFs.

---

## Screenshots

*(Add screenshots of your running app here before final submission:)*
- `docs/upload-ui.png` — PDF upload & indexing
- `docs/chat-answer.png` — Question answering with retrieved context chunks
- `docs/mongodb-atlas.png` — Stored 768-dim vectors in MongoDB Atlas
