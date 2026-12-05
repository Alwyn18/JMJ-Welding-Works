package com.jmjwelding.media;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.jmjwelding.exception.BadRequestException;
import com.jmjwelding.media.dto.MediaUploadResponse;
import com.jmjwelding.media.dto.UploadSignatureResponse;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.net.URI;
import java.net.URLEncoder;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.time.Duration;
import java.time.Instant;
import java.util.HexFormat;
import java.util.Map;
import java.util.Set;
import java.util.TreeMap;
import java.util.UUID;

@Slf4j
@Service
@RequiredArgsConstructor
public class CloudinaryService {

    private static final long MAX_IMAGE_BYTES = 10L * 1024 * 1024;
    private static final Set<String> ALLOWED_CONTENT_TYPES = Set.of(
            "image/jpeg", "image/jpg", "image/png", "image/webp"
    );
    private static final Set<String> OWNER_ONLY_FOLDERS = Set.of(
            "products", "designs", "categories", "materials"
    );
    private static final Set<String> GENERAL_FOLDERS = Set.of(
            "enquiries", "updates", "profiles", "general"
    );

    private final CloudinaryProperties properties;
    private final ObjectMapper objectMapper;
    private final HttpClient httpClient = HttpClient.newBuilder()
            .connectTimeout(Duration.ofSeconds(15))
            .build();

    public boolean isConfigured() {
        return isNotBlank(properties.getCloudName())
                && isNotBlank(properties.getApiKey())
                && isNotBlank(properties.getApiSecret());
    }

    public String resolveFolder(String requestedFolder, boolean isOwner) {
        String clean = (requestedFolder == null || requestedFolder.isBlank())
                ? "general"
                : requestedFolder.trim().toLowerCase();

        if (OWNER_ONLY_FOLDERS.contains(clean)) {
            if (!isOwner) {
                throw new BadRequestException("Only the workshop owner can upload to folder: " + clean);
            }
        } else if (!GENERAL_FOLDERS.contains(clean)) {
            throw new BadRequestException("Unsupported upload folder: " + clean);
        }

        String prefix = isNotBlank(properties.getFolderPrefix())
                ? properties.getFolderPrefix().trim().replaceAll("^/+|/+$", "")
                : "jmj-welding";
        return prefix + "/" + clean;
    }

    public UploadSignatureResponse createUploadSignature(String requestedFolder, boolean isOwner) {
        ensureConfigured();
        String folder = resolveFolder(requestedFolder, isOwner);
        long timestamp = Instant.now().getEpochSecond();

        Map<String, String> paramsToSign = Map.of(
                "folder", folder,
                "timestamp", String.valueOf(timestamp)
        );
        String signature = signParameters(paramsToSign, properties.getApiSecret());

        return UploadSignatureResponse.builder()
                .cloudName(properties.getCloudName())
                .apiKey(properties.getApiKey())
                .timestamp(timestamp)
                .folder(folder)
                .signature(signature)
                .uploadUrl("https://api.cloudinary.com/v1_1/" + properties.getCloudName() + "/image/upload")
                .build();
    }

    public MediaUploadResponse uploadImage(MultipartFile file, String requestedFolder, boolean isOwner) {
        validateImageFile(file);
        String folder = resolveFolder(requestedFolder, isOwner);

        if (!isConfigured()) {
            return saveLocally(file, requestedFolder);
        }

        long timestamp = Instant.now().getEpochSecond();
        String signature = signParameters(
                Map.of("folder", folder, "timestamp", String.valueOf(timestamp)),
                properties.getApiSecret()
        );

        String boundary = "----JmjBoundary" + UUID.randomUUID().toString().replace("-", "");
        try {
            byte[] multipartBody = buildMultipartBody(boundary, file, folder, timestamp, signature);
            HttpRequest request = HttpRequest.newBuilder()
                    .uri(URI.create("https://api.cloudinary.com/v1_1/" + properties.getCloudName() + "/image/upload"))
                    .timeout(Duration.ofSeconds(30))
                    .header("Content-Type", "multipart/form-data; boundary=" + boundary)
                    .POST(HttpRequest.BodyPublishers.ofByteArray(multipartBody))
                    .build();

            HttpResponse<String> response = httpClient.send(request, HttpResponse.BodyHandlers.ofString());
            if (response.statusCode() < 200 || response.statusCode() >= 300) {
                log.error("Cloudinary upload failed ({}): {}", response.statusCode(), response.body());
                throw new BadRequestException("Image upload to Cloudinary failed (status " + response.statusCode() + ")");
            }

            JsonNode root = objectMapper.readTree(response.body());
            return MediaUploadResponse.builder()
                    .url(root.path("secure_url").asText())
                    .publicId(root.path("public_id").asText())
                    .format(root.path("format").asText(null))
                    .width(root.has("width") ? root.get("width").asInt() : null)
                    .height(root.has("height") ? root.get("height").asInt() : null)
                    .bytes(root.has("bytes") ? root.get("bytes").asLong() : null)
                    .folder(folder)
                    .build();
        } catch (BadRequestException ex) {
            throw ex;
        } catch (InterruptedException ex) {
            Thread.currentThread().interrupt();
            throw new BadRequestException("Image upload interrupted");
        } catch (IOException ex) {
            log.error("Cloudinary upload IO error", ex);
            throw new BadRequestException("Failed to upload image to Cloudinary: " + ex.getMessage());
        }
    }

    public byte[] loadLocalAsset(String folder, String filename) {
        String safeFolder = (folder == null ? "general" : folder).replaceAll("[^a-zA-Z0-9_-]", "");
        String safeFile = (filename == null ? "" : filename).replaceAll("[^a-zA-Z0-9._-]", "");
        if (safeFolder.isEmpty() || safeFile.isEmpty() || safeFile.contains("..")) {
            throw new BadRequestException("Invalid asset path");
        }
        Path path = Path.of("uploads", safeFolder, safeFile);
        if (!Files.exists(path)) {
            throw new com.jmjwelding.exception.ResourceNotFoundException("Uploaded asset not found: " + safeFile);
        }
        try {
            return Files.readAllBytes(path);
        } catch (IOException ex) {
            throw new BadRequestException("Could not read local asset: " + ex.getMessage());
        }
    }

    private MediaUploadResponse saveLocally(MultipartFile file, String requestedFolder) {
        String cleanFolder = (requestedFolder == null || requestedFolder.isBlank())
                ? "general"
                : requestedFolder.trim().toLowerCase().replaceAll("[^a-z0-9_-]", "");
        String ct = file.getContentType() == null ? "image/jpeg" : file.getContentType().toLowerCase();
        String ext = ct.contains("png") ? "png" : ct.contains("webp") ? "webp" : "jpg";
        String filename = UUID.randomUUID().toString().replace("-", "") + "." + ext;
        try {
            Path dir = Path.of("uploads", cleanFolder);
            Files.createDirectories(dir);
            Path target = dir.resolve(filename);
            Files.write(target, file.getBytes());
            log.info("Stored uploaded media locally at {}", target.toAbsolutePath());
            return MediaUploadResponse.builder()
                    .url("/api/media/files/" + cleanFolder + "/" + filename)
                    .publicId("local:" + cleanFolder + "/" + filename)
                    .format(ext)
                    .bytes(file.getSize())
                    .folder(cleanFolder)
                    .build();
        } catch (IOException ex) {
            throw new BadRequestException("Failed to store uploaded image: " + ex.getMessage());
        }
    }

    public void deleteAsset(String publicId) {
        ensureConfigured();
        if (!isNotBlank(publicId)) {
            throw new BadRequestException("publicId is required");
        }
        sendDestroyRequest(publicId.trim());
    }

    public void deleteAssetQuietly(String publicId) {
        if (!isNotBlank(publicId) || !isConfigured()) {
            return;
        }
        try {
            sendDestroyRequest(publicId.trim());
        } catch (Exception ex) {
            log.warn("Failed to clean up Cloudinary asset {}: {}", publicId, ex.getMessage());
        }
    }

    public String signParameters(Map<String, String> params, String apiSecret) {
        TreeMap<String, String> sorted = new TreeMap<>();
        params.forEach((k, v) -> {
            if (v != null && !v.isBlank()) {
                sorted.put(k, v);
            }
        });

        StringBuilder payload = new StringBuilder();
        for (Map.Entry<String, String> entry : sorted.entrySet()) {
            if (!payload.isEmpty()) {
                payload.append('&');
            }
            payload.append(entry.getKey()).append('=').append(entry.getValue());
        }
        payload.append(apiSecret);

        try {
            MessageDigest md = MessageDigest.getInstance("SHA-1");
            byte[] digest = md.digest(payload.toString().getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(digest);
        } catch (NoSuchAlgorithmException ex) {
            throw new IllegalStateException("SHA-1 algorithm not available", ex);
        }
    }

    private void sendDestroyRequest(String publicId) {
        long timestamp = Instant.now().getEpochSecond();
        String signature = signParameters(
                Map.of("public_id", publicId, "timestamp", String.valueOf(timestamp)),
                properties.getApiSecret()
        );

        String form = "public_id=" + encode(publicId)
                + "&api_key=" + encode(properties.getApiKey())
                + "&timestamp=" + encode(String.valueOf(timestamp))
                + "&signature=" + encode(signature);

        try {
            HttpRequest request = HttpRequest.newBuilder()
                    .uri(URI.create("https://api.cloudinary.com/v1_1/" + properties.getCloudName() + "/image/destroy"))
                    .timeout(Duration.ofSeconds(15))
                    .header("Content-Type", "application/x-www-form-urlencoded")
                    .POST(HttpRequest.BodyPublishers.ofString(form))
                    .build();

            HttpResponse<String> response = httpClient.send(request, HttpResponse.BodyHandlers.ofString());
            if (response.statusCode() < 200 || response.statusCode() >= 300) {
                throw new BadRequestException("Cloudinary delete failed (status " + response.statusCode() + ")");
            }
        } catch (BadRequestException ex) {
            throw ex;
        } catch (InterruptedException ex) {
            Thread.currentThread().interrupt();
            throw new BadRequestException("Cloudinary delete interrupted");
        } catch (IOException ex) {
            throw new BadRequestException("Failed to delete asset from Cloudinary: " + ex.getMessage());
        }
    }

    private byte[] buildMultipartBody(
            String boundary,
            MultipartFile file,
            String folder,
            long timestamp,
            String signature) throws IOException {
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        writeFormField(out, boundary, "api_key", properties.getApiKey());
        writeFormField(out, boundary, "timestamp", String.valueOf(timestamp));
        writeFormField(out, boundary, "folder", folder);
        writeFormField(out, boundary, "signature", signature);
        writeFileField(out, boundary, file);
        out.write(("--" + boundary + "--\r\n").getBytes(StandardCharsets.UTF_8));
        return out.toByteArray();
    }

    private void writeFormField(ByteArrayOutputStream out, String boundary, String name, String value) throws IOException {
        String part = "--" + boundary + "\r\n"
                + "Content-Disposition: form-data; name=\"" + name + "\"\r\n\r\n"
                + value + "\r\n";
        out.write(part.getBytes(StandardCharsets.UTF_8));
    }

    private void writeFileField(ByteArrayOutputStream out, String boundary, MultipartFile file) throws IOException {
        String filename = file.getOriginalFilename() != null ? file.getOriginalFilename().replace("\"", "") : "image.jpg";
        String contentType = file.getContentType() != null ? file.getContentType() : "application/octet-stream";
        String header = "--" + boundary + "\r\n"
                + "Content-Disposition: form-data; name=\"file\"; filename=\"" + filename + "\"\r\n"
                + "Content-Type: " + contentType + "\r\n\r\n";
        out.write(header.getBytes(StandardCharsets.UTF_8));
        out.write(file.getBytes());
        out.write("\r\n".getBytes(StandardCharsets.UTF_8));
    }

    private void validateImageFile(MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new BadRequestException("Image file is required");
        }
        if (file.getSize() > MAX_IMAGE_BYTES) {
            throw new BadRequestException("Image exceeds maximum size of 10MB");
        }
        String contentType = file.getContentType();
        if (contentType == null || !ALLOWED_CONTENT_TYPES.contains(contentType.toLowerCase())) {
            throw new BadRequestException("Only JPEG, PNG, and WebP images are supported");
        }
    }

    private void ensureConfigured() {
        if (!isConfigured()) {
            throw new BadRequestException(
                    "Cloudinary is not configured. Set CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET.");
        }
    }

    private String encode(String value) {
        return URLEncoder.encode(value, StandardCharsets.UTF_8);
    }

    private boolean isNotBlank(String value) {
        return value != null && !value.isBlank();
    }
}
