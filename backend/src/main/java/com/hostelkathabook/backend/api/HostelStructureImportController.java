package com.hostelkathabook.backend.api;

import com.hostelkathabook.backend.api.dto.Responses;
import com.hostelkathabook.backend.application.HostelStructureImportService;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequestMapping("/api/v1/hostels/import")
public class HostelStructureImportController {
    private final HostelStructureImportService importService;

    public HostelStructureImportController(HostelStructureImportService importService) {
        this.importService = importService;
    }

    @PostMapping(value = "/preview", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public Responses.HostelStructureImportPreview preview(@RequestParam("file") MultipartFile file) {
        return importService.preview(file);
    }
}
