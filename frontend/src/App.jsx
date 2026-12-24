import { useEffect, useRef, useState } from 'react'

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080/api'

const SAMPLE_QUESTIONS = [
  'Summarize this document in simple points.',
  'What are the main topics covered?',
  'List the key definitions or takeaways.',
]

export default function App() {
  const [selectedFile, setSelectedFile] = useState(null)
  const [uploadedDoc, setUploadedDoc] = useState(null)
  const [uploading, setUploading] = useState(false)
  const [uploadError, setUploadError] = useState('')
  const [isDragging, setIsDragging] = useState(false)

  const [question, setQuestion] = useState('')
  const [messages, setMessages] = useState([])
  const [asking, setAsking] = useState(false)

  const chatEndRef = useRef(null)

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, asking])

  const handleFileSelect = (file) => {
    if (!file) return
    if (!file.name.toLowerCase().endsWith('.pdf')) {
      setUploadError('Please select a valid PDF (.pdf) file.')
      return
    }
    setSelectedFile(file)
    setUploadError('')
  }

  const handleUpload = async (e) => {
    e.preventDefault()
    if (!selectedFile || uploading) return

    setUploading(true)
    setUploadError('')

    const formData = new FormData()
    formData.append('file', selectedFile)

    try {
      const response = await fetch(`${API_BASE_URL}/documents/upload`, {
        method: 'POST',
        body: formData,
      })

      const data = await response.json()
      if (!response.ok) {
        throw new Error(data.error || 'Failed to upload PDF.')
      }

      setUploadedDoc(data)
      setMessages([
        {
          role: 'assistant',
          text: `"${data.filename}" is indexed and ready (${data.chunksStored} chunks stored in MongoDB). Ask me anything about it!`,
          sources: [],
        },
      ])
    } catch (err) {
      setUploadError(err.message)
    } finally {
      setUploading(false)
    }
  }

  const sendQuestion = async (textToAsk) => {
    const trimmed = textToAsk.trim()
    if (!trimmed || asking || !uploadedDoc) return

    setMessages((prev) => [...prev, { role: 'user', text: trimmed }])
    setQuestion('')
    setAsking(true)

    try {
      const response = await fetch(`${API_BASE_URL}/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question: trimmed,
          filename: uploadedDoc.filename,
        }),
      })

      const data = await response.json()
      if (!response.ok) {
        throw new Error(data.error || 'Failed to get answer.')
      }

      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          text: data.answer,
          sources: data.sources || [],
        },
      ])
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          text: `Error: ${err.message}`,
          sources: [],
        },
      ])
    } finally {
      setAsking(false)
    }
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    sendQuestion(question)
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-indigo-50/40 to-slate-100 flex flex-col items-center px-4 py-6">
      <div className="w-full max-w-4xl flex flex-col gap-4">
        {/* Top Header */}
        <header className="bg-white/90 backdrop-blur border border-slate-200/80 rounded-2xl px-6 py-4 shadow-sm flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-indigo-600 text-white flex items-center justify-center shadow-sm">
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M7 8h10M7 12h6m-6 4h4m6 4H5a2 2 0 01-2-2V6a2 2 0 012-2h9l5 5v11a2 2 0 01-2 2z" />
              </svg>
            </div>
            <div>
              <h1 className="text-lg font-bold text-slate-900 leading-tight">DocuChat</h1>
              <p className="text-xs text-slate-500">RAG PDF Assistant · Spring AI · Gemini · MongoDB Atlas</p>
            </div>
          </div>

          {uploadedDoc ? (
            <div className="flex items-center gap-2 bg-emerald-50 border border-emerald-200 text-emerald-700 px-3 py-1.5 rounded-full text-xs font-medium">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              <span className="truncate max-w-[200px]">{uploadedDoc.filename}</span>
              <span className="text-emerald-600/80">({uploadedDoc.chunksStored} chunks)</span>
            </div>
          ) : (
            <span className="text-xs text-slate-400 bg-slate-100 px-3 py-1.5 rounded-full">
              No PDF loaded
            </span>
          )}
        </header>

        {/* PDF Upload Bar */}
        <form
          onSubmit={handleUpload}
          onDragOver={(e) => {
            e.preventDefault()
            setIsDragging(true)
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={(e) => {
            e.preventDefault()
            setIsDragging(false)
            handleFileSelect(e.dataTransfer.files[0])
          }}
          className={`bg-white border-2 border-dashed rounded-2xl p-4 shadow-sm transition flex flex-col sm:flex-row items-center justify-between gap-3 ${
            isDragging ? 'border-indigo-500 bg-indigo-50/40' : 'border-slate-200'
          }`}
        >
          <label className="flex-1 flex items-center gap-3 cursor-pointer w-full">
            <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M4 16v2a2 2 0 002 2h12a2 2 0 002-2v-2M12 4v12m0-12l-4 4m4-4l4 4" />
              </svg>
            </div>
            <div className="min-w-0">
              <p className="text-sm font-medium text-slate-800 truncate">
                {selectedFile ? selectedFile.name : 'Choose a PDF or drag & drop here'}
              </p>
              <p className="text-xs text-slate-400">
                {selectedFile
                  ? `${(selectedFile.size / 1024).toFixed(1)} KB · Ready to upload`
                  : 'Max 20MB · Text-based PDFs work best'}
              </p>
            </div>
            <input
              type="file"
              accept="application/pdf"
              className="hidden"
              onChange={(e) => handleFileSelect(e.target.files[0])}
            />
          </label>

          <button
            type="submit"
            disabled={uploading || !selectedFile}
            className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-indigo-600 text-white text-sm font-medium hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed transition flex items-center justify-center gap-2 shrink-0 cursor-pointer"
          >
            {uploading && (
              <span className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />
            )}
            {uploading ? 'Indexing PDF...' : 'Upload PDF'}
          </button>
        </form>

        {uploadError && (
          <div className="bg-red-50 border border-red-200 text-red-700 text-sm rounded-xl px-4 py-3">
            {uploadError}
          </div>
        )}

        {/* Chat Container */}
        <div className="bg-white border border-slate-200/80 rounded-2xl shadow-sm flex flex-col h-[520px] overflow-hidden">
          <div className="flex-1 overflow-y-auto p-5 space-y-4">
            {messages.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center px-4">
                <div className="w-12 h-12 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center mb-3">
                  <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 4v-4z" />
                  </svg>
                </div>
                <p className="text-sm font-medium text-slate-700">Upload a PDF to start chatting</p>
                <p className="text-xs text-slate-400 mt-1 max-w-sm">
                  Your document will be split into chunks, embedded with Gemini, and searched using MongoDB Atlas Vector Search.
                </p>
              </div>
            ) : (
              messages.map((msg, idx) => (
                <div
                  key={idx}
                  className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}
                >
                  <div
                    className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
                      msg.role === 'user'
                        ? 'bg-indigo-600 text-white rounded-br-sm'
                        : 'bg-slate-100 text-slate-800 rounded-bl-sm'
                    }`}
                  >
                    {msg.text}
                  </div>

                  {msg.sources && msg.sources.length > 0 && (
                    <details className="mt-1.5 max-w-[85%] text-xs text-slate-500">
                      <summary className="cursor-pointer hover:text-indigo-600 font-medium">
                        Retrieved context ({msg.sources.length} chunks)
                      </summary>
                      <div className="mt-1.5 space-y-1.5 pl-3 border-l-2 border-indigo-200">
                        {msg.sources.map((src, sIdx) => (
                          <p key={sIdx} className="bg-slate-50 rounded-lg p-2 text-slate-600">
                            {src}
                          </p>
                        ))}
                      </div>
                    </details>
                  )}
                </div>
              ))
            )}

            {asking && (
              <div className="flex items-start">
                <div className="bg-slate-100 text-slate-500 rounded-2xl rounded-bl-sm px-4 py-3 text-sm flex items-center gap-1.5">
                  <span className="w-2 h-2 bg-slate-400 rounded-full animate-bounce" />
                  <span className="w-2 h-2 bg-slate-400 rounded-full animate-bounce [animation-delay:150ms]" />
                  <span className="w-2 h-2 bg-slate-400 rounded-full animate-bounce [animation-delay:300ms]" />
                </div>
              </div>
            )}

            <div ref={chatEndRef} />
          </div>

          {/* Quick Starter Prompts (shown right after upload) */}
          {uploadedDoc && messages.length === 1 && !asking && (
            <div className="px-4 pb-2 flex flex-wrap gap-2">
              {SAMPLE_QUESTIONS.map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => sendQuestion(q)}
                  className="text-xs bg-indigo-50 hover:bg-indigo-100 text-indigo-700 px-3 py-1.5 rounded-full transition cursor-pointer"
                >
                  {q}
                </button>
              ))}
            </div>
          )}

          {/* Input Bar */}
          <form onSubmit={handleSubmit} className="border-t border-slate-200 p-3 bg-slate-50/60 flex gap-2">
            <input
              type="text"
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder={uploadedDoc ? 'Ask a question about your PDF...' : 'Upload a PDF first...'}
              disabled={!uploadedDoc || asking}
              className="flex-1 px-4 py-2.5 text-sm bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 disabled:bg-slate-100"
            />
            <button
              type="submit"
              disabled={!uploadedDoc || asking || !question.trim()}
              className="px-5 py-2.5 rounded-xl bg-indigo-600 text-white text-sm font-medium hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed transition cursor-pointer"
            >
              Send
            </button>
          </form>
        </div>
      </div>
    </div>
  )
}
