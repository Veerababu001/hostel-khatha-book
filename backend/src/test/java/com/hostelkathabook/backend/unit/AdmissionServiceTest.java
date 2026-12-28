package com.hostelkathabook.backend.unit;

import com.hostelkathabook.backend.api.dto.Requests;
import com.hostelkathabook.backend.application.AdmissionService;
import com.hostelkathabook.backend.application.BedService;
import com.hostelkathabook.backend.application.HostelService;
import com.hostelkathabook.backend.domain.*;
import com.hostelkathabook.backend.persistence.AdmissionRepository;
import com.hostelkathabook.backend.persistence.HostellerRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class AdmissionServiceTest {
    @Mock private AdmissionRepository admissions;
    @Mock private HostellerRepository hostellers;
    @Mock private HostelService hostelService;
    @Mock private BedService bedService;
    @InjectMocks private AdmissionService service;

    private final LocalDate today = LocalDate.now();
    private Hostel hostel;
    private Hosteller hosteller;
    private Bed bed;

    @BeforeEach
    void setUp() {
        Owner owner = new Owner("Owner", "owner@example.test", "+919876500001", "hash");
        hostel = new Hostel(owner, "Hostel", "City", null, null, null, BigDecimal.ZERO, HostelStatus.ACTIVE);
        Room room = new Room(hostel, 1, "First", "101", RoomType.DOUBLE, BigDecimal.ZERO,
                null, null, null, null, RoomStatus.ACTIVE);
        bed = new Bed(room, "A", BedStatus.AVAILABLE, null);
        hosteller = new Hosteller(owner, "Student", "+919876500002", null, null, null, null, null, null,
                HostellerStatus.ACTIVE);
    }

    private Requests.AdmissionCreate request() {
        return new Requests.AdmissionCreate(5L, 7L, today, null, new BigDecimal("6000"), BigDecimal.ZERO, null, null);
    }

    private void givenHostellerAndBed() {
        when(hostelService.requireOwnedHostel(1L, 2L)).thenReturn(hostel);
        when(hostellers.findByHostellerIdAndOwner_OwnerId(5L, 1L)).thenReturn(Optional.of(hosteller));
        when(bedService.requireOwnedBed(1L, 2L, 7L)).thenReturn(bed);
    }

    @Test
    void create_availableBed_savesActiveAdmission() {
        givenHostellerAndBed();
        when(admissions.save(any(Admission.class))).thenAnswer(call -> call.getArgument(0));

        assertThat(service.create(1L, 2L, request()).status()).isEqualTo(AdmissionStatus.ACTIVE);
    }

    @Test
    void create_occupiedBed_isRejectedAndNotSaved() {
        givenHostellerAndBed();
        bed.setStatus(BedStatus.OCCUPIED);

        assertThatThrownBy(() -> service.create(1L, 2L, request()))
                .hasFieldOrPropertyWithValue("code", "BED_NOT_AVAILABLE");
        verify(admissions, never()).save(any());
    }

    @Test
    void create_inactiveHostel_isRejected() {
        hostel.setStatus(HostelStatus.INACTIVE);
        when(hostelService.requireOwnedHostel(1L, 2L)).thenReturn(hostel);

        assertThatThrownBy(() -> service.create(1L, 2L, request()))
                .hasFieldOrPropertyWithValue("code", "HOSTEL_INACTIVE");
    }

    @Test
    void checkout_completesAdmissionAndDeactivatesHosteller() {
        Admission admission = new Admission(hosteller, bed, today, null, new BigDecimal("6000"),
                BigDecimal.ZERO, null, null);
        when(admissions.findOwnedAdmission(9L, 2L, 1L)).thenReturn(Optional.of(admission));

        assertThat(service.checkout(1L, 2L, 9L).status()).isEqualTo(AdmissionStatus.COMPLETED);
        assertThat(hosteller.getStatus()).isEqualTo(HostellerStatus.INACTIVE);
        assertThatThrownBy(() -> service.checkout(1L, 2L, 9L))
                .hasFieldOrPropertyWithValue("code", "ADMISSION_NOT_ACTIVE");
    }
}