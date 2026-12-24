package com.docuchat.service;

import com.docuchat.dto.UploadResponse;
import org.springframework.ai.document.Document;
import org.springframework.ai.reader.pdf.PagePdfDocumentReader;
import org.springframework.ai.transformer.splitter.TokenTextSplitter;
import org.springframework.ai.vectorstore.VectorStore;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

@Service
public class PdfIngestionService {

    private final VectorStore vectorStore;

    public PdfIngestionService(VectorStore vectorStore) {
        this.vectorStore = vectorStore;
    }

    public UploadResponse ingestPdf(MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new IllegalArgumentException("Please select a non-empty PDF file.");
        }

        String filename = file.getOriginalFilename() != null ? file.getOriginalFilename() : "document.pdf";
        if (!filename.toLowerCase().endsWith(".pdf")) {
            throw new IllegalArgumentException("Only PDF files are supported.");
        }

        // 1. Extract text page-by-page from the uploaded PDF
        PagePdfDocumentReader pdfReader = new PagePdfDocumentReader(file.getResource());
        List<Document> pages = pdfReader.read();

        if (pages.isEmpty()) {
            throw new IllegalArgumentException("Could not extract any text from this PDF.");
        }

        // Tag each page with the filename so we can filter or cite it later
        for (Document page : pages) {
            page.getMetadata().put("filename", filename);
        }

        // 2. Split pages into smaller overlapping chunks for accurate vector search
        TokenTextSplitter splitter = new TokenTextSplitter();
        List<Document> chunks = splitter.apply(pages);

        // 3. Generate Gemini embeddings and save chunks in batches to respect Free Tier rate limits (100 req/min)
        int batchSize = 40;
        for (int i = 0; i < chunks.size(); i += batchSize) {
            int end = Math.min(i + batchSize, chunks.size());
            List<Document> batch = chunks.subList(i, end);
            vectorStore.add(batch);

            if (end < chunks.size()) {
                try {
                    Thread.sleep(62_000);
                } catch (InterruptedException e) {
                    Thread.currentThread().interrupt();
                    throw new RuntimeException("PDF processing was interrupted.", e);
                }
            }
        }

        return new UploadResponse(
                filename,
                chunks.size(),
                "PDF processed and stored successfully."
        );
    }
}
