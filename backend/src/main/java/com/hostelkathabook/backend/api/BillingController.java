package com.hostelkathabook.backend.api;

import com.hostelkathabook.backend.api.dto.Requests;
import com.hostelkathabook.backend.api.dto.Responses;
import com.hostelkathabook.backend.application.BillingService;
import com.hostelkathabook.backend.security.CurrentOwner;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.net.URI;
import java.util.List;

@RestController
@RequestMapping("/api/v1/hostels/{hostelId}/admissions/{admissionId}/billing-cycles")
public class BillingController {
    private final BillingService service;

    public BillingController(BillingService service) { this.service = service; }

    @GetMapping
    public List<Responses.BillingCycleView> listCycles(@AuthenticationPrincipal Jwt jwt,
                                                       @PathVariable Long hostelId,
                                                       @PathVariable Long admissionId) {
        return service.listCycles(CurrentOwner.id(jwt), hostelId, admissionId);
    }

    @PostMapping
    public ResponseEntity<Responses.BillingCycleView> issueCycle(@AuthenticationPrincipal Jwt jwt,
                                                                  @PathVariable Long hostelId,
                                                                  @PathVariable Long admissionId,
                                                                  @Valid @RequestBody Requests.BillingCycleCreate request) {
        Responses.BillingCycleView created = service.issueCycle(CurrentOwner.id(jwt), hostelId, admissionId, request);
        return ResponseEntity.created(URI.create("/api/v1/hostels/" + hostelId + "/admissions/" + admissionId
                + "/billing-cycles/" + created.billingCycleId())).body(created);
    }

    @GetMapping("/{cycleId}/payments")
    public List<Responses.PaymentView> listPayments(@AuthenticationPrincipal Jwt jwt,
                                                    @PathVariable Long hostelId,
                                                    @PathVariable Long admissionId,
                                                    @PathVariable Long cycleId) {
        return service.listPayments(CurrentOwner.id(jwt), hostelId, admissionId, cycleId);
    }

    @PostMapping("/{cycleId}/payments")
    public ResponseEntity<Responses.PaymentView> recordPayment(@AuthenticationPrincipal Jwt jwt,
                                                               @PathVariable Long hostelId,
                                                               @PathVariable Long admissionId,
                                                               @PathVariable Long cycleId,
                                                               @Valid @RequestBody Requests.PaymentCreate request) {
        Responses.PaymentView created = service.recordPayment(CurrentOwner.id(jwt), hostelId, admissionId,
                cycleId, request);
        return ResponseEntity.created(URI.create("/api/v1/hostels/" + hostelId + "/admissions/" + admissionId
                + "/billing-cycles/" + cycleId + "/payments/" + created.paymentId())).body(created);
    }
}
