package com.hostelkathabook.backend.api;

import com.hostelkathabook.backend.api.dto.Requests;
import com.hostelkathabook.backend.api.dto.Responses;
import com.hostelkathabook.backend.application.ExpenseService;
import com.hostelkathabook.backend.security.CurrentOwner;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.net.URI;
import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/api/v1/hostels/{hostelId}")
public class ExpenseController {
    private final ExpenseService service;

    public ExpenseController(ExpenseService service) { this.service = service; }

    @GetMapping("/expenses")
    public List<Responses.ExpenseView> list(@AuthenticationPrincipal Jwt jwt, @PathVariable Long hostelId,
                                            @RequestParam(required = false) LocalDate from,
                                            @RequestParam(required = false) LocalDate to) {
        return service.list(CurrentOwner.id(jwt), hostelId, from, to);
    }

    @PostMapping("/expenses")
    public ResponseEntity<Responses.ExpenseView> create(@AuthenticationPrincipal Jwt jwt,
                                                        @PathVariable Long hostelId,
                                                        @Valid @RequestBody Requests.ExpenseCreate request) {
        Responses.ExpenseView created = service.create(CurrentOwner.id(jwt), hostelId, request);
        return ResponseEntity.created(URI.create("/api/v1/hostels/" + hostelId + "/expenses/" + created.expenseId()))
                .body(created);
    }

    @PutMapping("/expenses/{expenseId}")
    public Responses.ExpenseView update(@AuthenticationPrincipal Jwt jwt, @PathVariable Long hostelId,
                                        @PathVariable Long expenseId,
                                        @Valid @RequestBody Requests.ExpenseCreate request) {
        return service.update(CurrentOwner.id(jwt), hostelId, expenseId, request);
    }

    @DeleteMapping("/expenses/{expenseId}")
    public ResponseEntity<Void> delete(@AuthenticationPrincipal Jwt jwt, @PathVariable Long hostelId,
                                       @PathVariable Long expenseId) {
        service.delete(CurrentOwner.id(jwt), hostelId, expenseId);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/financial-summary")
    public Responses.FinancialSummaryView summary(@AuthenticationPrincipal Jwt jwt, @PathVariable Long hostelId,
                                                  @RequestParam(required = false) LocalDate from,
                                                  @RequestParam(required = false) LocalDate to) {
        return service.summary(CurrentOwner.id(jwt), hostelId, from, to);
    }
}
