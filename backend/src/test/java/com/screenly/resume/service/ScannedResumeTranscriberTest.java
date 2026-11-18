package com.screenly.resume.service;

import com.screenly.ai.client.FakeLlmClient;
import com.screenly.resume.entity.Resume;
import com.screenly.storage.FileStorage;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.core.io.ByteArrayResource;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

/** A8b (G45): dự phòng đọc PDF scan bằng Gemini. */
class ScannedResumeTranscriberTest {

    private static final String SCANNED = "Page 1    Page 2";
    private static final String GOOD_TEXT =
            "Work Experience\n" + "Backend developer building payment APIs with Java and Spring Boot. ".repeat(5);

    private FakeLlmClient llm;
    private FileStorage storage;

    @BeforeEach
    void setUp() {
        llm = new FakeLlmClient();
        storage = mock(FileStorage.class);
        when(storage.loadAsResource("cv.pdf")).thenReturn(new ByteArrayResource("%PDF".getBytes()));
    }

    private static Resume pdf() {
        return Resume.builder().id(1L).originalFilename("cv.pdf").contentType("application/pdf").storageKey("cv.pdf").build();
    }

    @Test
    void readableTikaText_isKept_withoutCallingModel() {
        llm.setTranscriptionResponse("should not be used");
        String tika = GOOD_TEXT + " tika";

        assertEquals(tika, new ScannedResumeTranscriber(llm, storage, true).recoverIfUnreadable(pdf(), tika));
    }

    @Test
    void scannedPdf_usesTranscription_whenItIsReadable() {
        llm.setTranscriptionResponse("  " + GOOD_TEXT + "  ");

        assertEquals(GOOD_TEXT.trim(), new ScannedResumeTranscriber(llm, storage, true).recoverIfUnreadable(pdf(), SCANNED));
    }

    @Test
    void transcriptionStillUnreadable_keepsTikaText() {
        llm.setTranscriptionResponse("abc");

        assertEquals(SCANNED, new ScannedResumeTranscriber(llm, storage, true).recoverIfUnreadable(pdf(), SCANNED));
    }

    @Test
    void modelFailure_keepsTikaText() {
        FileStorage broken = mock(FileStorage.class);
        when(broken.loadAsResource("cv.pdf")).thenThrow(new IllegalStateException("missing file"));

        assertEquals(SCANNED, new ScannedResumeTranscriber(llm, broken, true).recoverIfUnreadable(pdf(), SCANNED));
    }

    @Test
    void docxOrDisabled_isNotSentToModel() {
        llm.setTranscriptionResponse(GOOD_TEXT);
        Resume docx = Resume.builder().id(2L).originalFilename("cv.docx")
                .contentType("application/vnd.openxmlformats-officedocument.wordprocessingml.document").storageKey("cv.pdf").build();

        assertEquals(SCANNED, new ScannedResumeTranscriber(llm, storage, true).recoverIfUnreadable(docx, SCANNED));
        assertEquals(SCANNED, new ScannedResumeTranscriber(llm, storage, false).recoverIfUnreadable(pdf(), SCANNED));
    }

    @Test
    void isPdf_byContentTypeOrExtension() {
        assertTrue(ScannedResumeTranscriber.isPdf(pdf()));
        assertTrue(ScannedResumeTranscriber.isPdf(Resume.builder().originalFilename("CV.PDF").build()));
        assertFalse(ScannedResumeTranscriber.isPdf(Resume.builder().originalFilename("cv.docx").build()));
    }
}
