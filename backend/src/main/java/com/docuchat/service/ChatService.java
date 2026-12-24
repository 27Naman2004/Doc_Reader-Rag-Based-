package com.docuchat.service;

import com.docuchat.dto.ChatResponse;
import org.springframework.ai.chat.client.ChatClient;
import org.springframework.ai.document.Document;
import org.springframework.ai.vectorstore.SearchRequest;
import org.springframework.ai.vectorstore.VectorStore;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.stream.Collectors;

@Service
public class ChatService {

    private static final String SYSTEM_PROMPT =
            "You are DocuChat, a helpful assistant that answers questions about uploaded PDF documents.\n"
            + "Use ONLY the provided context to answer the user's question.\n"
            + "If the answer is not in the context, say clearly: \"I couldn't find that information in the uploaded PDF.\"\n"
            + "Keep your answers clear, accurate, and concise.";

    private final ChatClient chatClient;
    private final VectorStore vectorStore;

    public ChatService(ChatClient.Builder chatClientBuilder, VectorStore vectorStore) {
        this.chatClient = chatClientBuilder.build();
        this.vectorStore = vectorStore;
    }

    public ChatResponse askQuestion(String question, String filename) {
        if (question == null || question.isBlank()) {
            throw new IllegalArgumentException("Question cannot be empty.");
        }

        // 1. Build vector search request (top 4 most relevant chunks)
        SearchRequest searchRequest = SearchRequest.builder()
                .query(question)
                .topK(4)
                .build();

        // 2. Retrieve matching chunks from MongoDB Atlas Vector Search
        List<Document> relevantChunks = vectorStore.similaritySearch(searchRequest);

        if (relevantChunks == null || relevantChunks.isEmpty()) {
            return new ChatResponse(
                    "I couldn't find any relevant information in the uploaded PDF.",
                    List.of()
            );
        }

        // 3. Combine chunk texts into one context block
        String context = relevantChunks.stream()
                .map(Document::getText)
                .collect(Collectors.joining("\n\n---\n\n"));

        // 4. Send context + question to Gemini and get the answer
        String userPrompt = "Context from PDF:\n" + context + "\n\nQuestion: " + question;

        String answer = chatClient.prompt()
                .system(SYSTEM_PROMPT)
                .user(userPrompt)
                .call()
                .content();

        List<String> sources = relevantChunks.stream()
                .map(doc -> {
                    String text = doc.getText();
                    return text.length() > 140 ? text.substring(0, 140) + "..." : text;
                })
                .toList();

        return new ChatResponse(answer, sources);
    }
}
