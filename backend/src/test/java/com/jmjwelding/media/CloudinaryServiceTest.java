package com.jmjwelding.media;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.jmjwelding.exception.BadRequestException;
import com.jmjwelding.media.dto.UploadSignatureResponse;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockMultipartFile;

import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class CloudinaryServiceTest {

    private CloudinaryProperties properties;
    private CloudinaryService service;

    @BeforeEach
    void setUp() {
        properties = new CloudinaryProperties();
        properties.setCloudName("demo-cloud");
        properties.setApiKey("123456789");
        properties.setApiSecret("abcd");
        properties.setFolderPrefix("jmj-welding");
        service = new CloudinaryService(properties, new ObjectMapper());
    }

    @Test
    void signParametersMatchesCloudinarySha1Spec() {
        // Cloudinary docs example pattern: sorted key=value joined by & + apiSecret
        String sig = service.signParameters(
                Map.of("timestamp", "1315060510", "public_id", "sample_image"),
                "abcd"
        );
        // SHA-1("public_id=sample_image&timestamp=1315060510abcd")
        assertThat(sig).isEqualTo("b4ad47fb4e25c7bf5f92a20089f9db59bc302313");
    }

    @Test
    void nonOwnerCannotUploadToProductsFolder() {
        assertThatThrownBy(() -> service.resolveFolder("products", false))
                .isInstanceOf(BadRequestException.class)
                .hasMessageContaining("workshop owner");
    }

    @Test
    void ownerCanCreateUploadSignatureForProducts() {
        UploadSignatureResponse response = service.createUploadSignature("products", true);
        assertThat(response.getCloudName()).isEqualTo("demo-cloud");
        assertThat(response.getFolder()).isEqualTo("jmj-welding/products");
        assertThat(response.getSignature()).hasSize(40);
        assertThat(response.getUploadUrl()).isEqualTo("https://api.cloudinary.com/v1_1/demo-cloud/image/upload");
    }

    @Test
    void rejectsUnsupportedMimeTypeBeforeCallingCloudinary() {
        MockMultipartFile file = new MockMultipartFile(
                "file", "malware.exe", "application/octet-stream", new byte[]{1, 2, 3});

        assertThatThrownBy(() -> service.uploadImage(file, "general", true))
                .isInstanceOf(BadRequestException.class)
                .hasMessageContaining("JPEG, PNG, and WebP");
    }
}
