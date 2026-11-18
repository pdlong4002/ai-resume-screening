package com.screenly.storage;

import com.screenly.common.exception.AppException;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockMultipartFile;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

/** N14a: ảnh đại diện nhận diện bằng magic bytes, không tin tên file / content-type. */
class AvatarImageTest {

    private static final byte[] JPEG = {(byte) 0xFF, (byte) 0xD8, (byte) 0xFF, (byte) 0xE0, 0, 0};
    private static final byte[] PNG = {(byte) 0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A, 0};
    private static final byte[] WEBP = {0x52, 0x49, 0x46, 0x46, 0, 0, 0, 0, 0x57, 0x45, 0x42, 0x50, 0};

    @Test
    void detectsJpegPngWebp_byContent() {
        assertEquals("jpg", AvatarImage.detect(JPEG).extension());
        assertEquals("image/png", AvatarImage.detect(PNG).contentType());
        assertEquals("webp", AvatarImage.detect(WEBP).extension());
    }

    @Test
    void rejectsOtherFormats_evenIfNamedLikeAnImage() {
        MockMultipartFile fakePng = new MockMultipartFile("file", "photo.png", "image/png", "%PDF-1.7 not an image".getBytes());
        MockMultipartFile gif = new MockMultipartFile("file", "a.gif", "image/gif", "GIF89a......".getBytes());

        assertThrows(AppException.class, () -> AvatarImage.from(fakePng));
        assertThrows(AppException.class, () -> AvatarImage.from(gif));
    }

    @Test
    void rejectsEmptyAndTooLarge() {
        byte[] big = new byte[(int) AvatarImage.MAX_SIZE + 1];
        System.arraycopy(PNG, 0, big, 0, PNG.length);

        assertThrows(AppException.class, () -> AvatarImage.from(new MockMultipartFile("file", "a.png", "image/png", new byte[0])));
        assertThrows(AppException.class, () -> AvatarImage.from(new MockMultipartFile("file", "a.png", "image/png", big)));
    }

    @Test
    void contentTypeOfStoredKey() {
        assertEquals("image/webp", AvatarImage.contentTypeOf("x.webp"));
        assertEquals("image/png", AvatarImage.contentTypeOf("x.png"));
        assertEquals("image/jpeg", AvatarImage.contentTypeOf("x.jpg"));
    }
}
