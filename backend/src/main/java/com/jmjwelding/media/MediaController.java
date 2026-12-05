package com.jmjwelding.media;

import com.jmjwelding.common.ApiResponse;
import com.jmjwelding.common.SecurityUtil;
import com.jmjwelding.media.dto.MediaUploadResponse;
import com.jmjwelding.media.dto.UploadSignatureResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequestMapping("/api/media")
@RequiredArgsConstructor
public class MediaController {

    private final CloudinaryService cloudinaryService;
    private final SecurityUtil securityUtil;

    @PostMapping(value = "/upload", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<ApiResponse<MediaUploadResponse>> upload(
            @RequestParam("file") MultipartFile file,
            @RequestParam(defaultValue = "general") String folder) {
        MediaUploadResponse uploaded = cloudinaryService.uploadImage(file, folder, securityUtil.isOwner());
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok("Image uploaded", uploaded));
    }

    @GetMapping("/signature")
    public ResponseEntity<ApiResponse<UploadSignatureResponse>> signature(
            @RequestParam(defaultValue = "general") String folder) {
        UploadSignatureResponse signature = cloudinaryService.createUploadSignature(folder, securityUtil.isOwner());
        return ResponseEntity.ok(ApiResponse.ok(signature));
    }

    @GetMapping("/files/{folder}/{filename}")
    public ResponseEntity<byte[]> getLocalFile(
            @PathVariable String folder,
            @PathVariable String filename) {
        byte[] bytes = cloudinaryService.loadLocalAsset(folder, filename);
        MediaType type = filename.endsWith(".png")
                ? MediaType.IMAGE_PNG
                : filename.endsWith(".webp")
                ? MediaType.parseMediaType("image/webp")
                : MediaType.IMAGE_JPEG;
        return ResponseEntity.ok().contentType(type).body(bytes);
    }

    @DeleteMapping
    @PreAuthorize("hasRole('OWNER')")
    public ResponseEntity<ApiResponse<Void>> delete(@RequestParam String publicId) {
        cloudinaryService.deleteAsset(publicId);
        return ResponseEntity.ok(ApiResponse.ok("Media deleted", null));
    }
}
