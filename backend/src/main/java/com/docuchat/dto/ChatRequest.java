package com.docuchat.dto;

public class ChatRequest {

    private String question;
    private String filename;

    public ChatRequest() {
    }

    public ChatRequest(String question, String filename) {
        this.question = question;
        this.filename = filename;
    }

    public String getQuestion() {
        return question;
    }

    public void setQuestion(String question) {
        this.question = question;
    }

    public String getFilename() {
        return filename;
    }

    public void setFilename(String filename) {
        this.filename = filename;
    }
}
