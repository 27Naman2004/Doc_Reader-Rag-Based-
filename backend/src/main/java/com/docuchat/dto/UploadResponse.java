package com.docuchat.dto;

public class UploadResponse {

    private String filename;
    private int chunksStored;
    private String message;

    public UploadResponse() {
    }

    public UploadResponse(String filename, int chunksStored, String message) {
        this.filename = filename;
        this.chunksStored = chunksStored;
        this.message = message;
    }

    public String getFilename() {
        return filename;
    }

    public void setFilename(String filename) {
        this.filename = filename;
    }

    public int getChunksStored() {
        return chunksStored;
    }

    public void setChunksStored(int chunksStored) {
        this.chunksStored = chunksStored;
    }

    public String getMessage() {
        return message;
    }

    public void setMessage(String message) {
        this.message = message;
    }
}
