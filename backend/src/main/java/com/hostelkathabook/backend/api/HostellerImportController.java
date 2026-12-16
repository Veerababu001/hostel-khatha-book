package com.hostelkathabook.backend.api;

import com.hostelkathabook.backend.api.dto.Requests;
import com.hostelkathabook.backend.api.dto.Responses;
import com.hostelkathabook.backend.application.HostellerImportService;
import com.hostelkathabook.backend.security.CurrentOwner;
import jakarta.validation.Valid;
import org.springframework.http.MediaType;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequestMapping("/api/v1/hostellers/import")
public class HostellerImportController {
    private final HostellerImportService importService;

    public HostellerImportController(HostellerImportService importService) {
        this.importService = importService;
    }

    @PostMapping(value = "/preview", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public Responses.HostellerImportPreview preview(@AuthenticationPrincipal Jwt jwt,
                                                     @RequestParam("file") MultipartFile file) {
        return importService.preview(CurrentOwner.id(jwt), file);
    }

    @PostMapping("/confirm")
    public Responses.HostellerImportResult confirm(@AuthenticationPrincipal Jwt jwt,
                                                    @Valid @RequestBody Requests.HostellerImportConfirm request) {
        return importService.confirm(CurrentOwner.id(jwt), request);
    }
}
