# ASTU Study Companion

An AI-powered study assistant that helps ASTU students learn from their lecture materials using Retrieval-Augmented Generation (RAG).

Upload lecture PDFs, ask questions, and receive AI-generated answers grounded in the uploaded documents.

## Features

- **PDF Upload:** Upload lecture notes and PDF documents.
- **Text Extraction:** Extract readable text from PDF files.
- **Text Chunking:** Split documents into overlapping text chunks.
- **AI Embeddings:** Generate document and query embeddings using Google Gemini.
- **Vector Storage:** Store document chunks and embeddings in ChromaDB.
- **Semantic Search:** Retrieve relevant lecture content based on questions.
- **AI Study Chat:** Generate answers using Gemini and retrieved lecture context.
- **Source References:** Display the retrieved document chunks used to answer questions.
- **Markdown Answers:** Display formatted AI responses.

## Tech Stack

| Technology | Purpose |
|---|---|
| Next.js 16 | Frontend and backend |
| React | User interface |
| JavaScript | Application development |
| Tailwind CSS | Styling |
| Google Gemini API | AI responses and embeddings |
| ChromaDB | Vector database |
| pdf-parse | PDF text extraction |
| Lucide React | Icons |

## Architecture

1. Student uploads a PDF.
2. The backend extracts its text.
3. Extracted text is divided into overlapping chunks.
4. Gemini generates embeddings for each chunk.
5. ChromaDB stores the chunks and embeddings.
6. Student asks a question.
7. Gemini generates an embedding for the question.
8. ChromaDB retrieves relevant chunks using semantic search.
9. Gemini generates an answer using the retrieved context.

## Requirements

- Node.js 22 or later
- npm
- Google Gemini API key
- Podman (or another compatible container runtime)

## Installation

Clone the repository:

```bash
git clone YOUR_GITHUB_REPOSITORY_URL
cd astu-study-companion
```

Install dependencies:

```bash
npm install
```

## Environment Configuration

Create a `.env.local` file in the project root:

```env
GEMINI_API_KEY=your_gemini_api_key
CHROMA_URL=http://localhost:8000
```

Get a Gemini API key from:

https://aistudio.google.com/apikey

Never commit your `.env.local` file or expose your API key.

## Start ChromaDB

Using Podman:

```bash
mkdir -p ~/chroma-data
```

Start the ChromaDB container:

```bash
podman run -d \
  --name astu-chromadb \
  -p 127.0.0.1:8000:8000 \
  -v ~/chroma-data:/data:Z \
  docker.io/chromadb/chroma:1.5.3
```

Check whether ChromaDB is running:

```bash
podman ps
```

Check its heartbeat:

```bash
curl http://localhost:8000/api/v2/heartbeat
```

## Run the Application

Start the Next.js development server:

```bash
npm run dev
```

Open:

http://localhost:3000

## Project Structure

```text
astu-study-companion/
├── app/
│   ├── api/
│   │   ├── chat/
│   │   ├── documents/
│   │   │   ├── upload/
│   │   │   └── search/
│   │   ├── chroma/
│   │   └── embeddings/
│   ├── page.js
│   └── ...
├── lib/
│   ├── chroma.js
│   └── chunkText.js
├── public/
├── .env.example
├── .gitignore
├── package.json
└── README.md
```

## Future Improvements

- Persistent document management
- Document deletion
- Study history
- Improved source citations with PDF page numbers
- Better retrieval and ranking
- User authentication
- Conversation history

## Project Goal

This project was developed as part of the ASTU Excellence Club AI Bootcamp to demonstrate how Retrieval-Augmented Generation can be implemented using modern JavaScript technologies.

## License

This project is for educational purposes.