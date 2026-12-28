package com.hostelkathabook.backend.unit;

import com.hostelkathabook.backend.api.dto.Requests;
import com.hostelkathabook.backend.api.dto.Responses;
import com.hostelkathabook.backend.application.HostelService;
import com.hostelkathabook.backend.common.NotFoundException;
import com.hostelkathabook.backend.domain.Hostel;
import com.hostelkathabook.backend.domain.HostelStatus;
import com.hostelkathabook.backend.domain.Owner;
import com.hostelkathabook.backend.persistence.HostelRepository;
import com.hostelkathabook.backend.persistence.OwnerRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class HostelServiceTest {

    @Mock
    private HostelRepository hostelRepository;

    @Mock
    private OwnerRepository ownerRepository;

    @InjectMocks
    private HostelService hostelService;

    private Owner mockOwner;
    private Hostel mockHostel;

    @BeforeEach
    void setUp() {
        mockOwner = new Owner("Test Owner", "owner@example.com", "+1234567890", "encoded_password");
        mockHostel = new Hostel(mockOwner, "Sunrise Hostel", "Downtown", "123 Main St", "City", null, BigDecimal.valueOf(5000), HostelStatus.ACTIVE);
    }

    @Test
    @DisplayName("list() should return hostels scoped to owner")
    void list_ShouldReturnOwnerHostels() {
        when(hostelRepository.findAllByOwner_OwnerIdOrderByHostelName(1L))
                .thenReturn(List.of(mockHostel));

        List<Responses.HostelView> result = hostelService.list(1L);

        assertThat(result).hasSize(1);
        assertThat(result.get(0).hostelName()).isEqualTo("Sunrise Hostel");
        verify(hostelRepository, times(1)).findAllByOwner_OwnerIdOrderByHostelName(1L);
    }

    @Test
    @DisplayName("create() should persist new hostel when owner exists")
    void create_WhenOwnerExists_ShouldSaveHostel() {
        Requests.HostelSave request = new Requests.HostelSave(
                "Green Valley", "Uptown", "Street 5", "Metro", null, null, null, null, null, null,
                BigDecimal.valueOf(3000), HostelStatus.ACTIVE, "brick"
        );
        when(ownerRepository.findById(1L)).thenReturn(Optional.of(mockOwner));
        when(hostelRepository.save(any(Hostel.class))).thenAnswer(invocation -> invocation.getArgument(0));

        Responses.HostelView created = hostelService.create(1L, request);

        assertThat(created).isNotNull();
        assertThat(created.hostelName()).isEqualTo("Green Valley");
        assertThat(created.elevationDesign()).isEqualTo("brick");
        verify(hostelRepository).save(any(Hostel.class));
    }

    @Test
    @DisplayName("create() should throw NotFoundException if owner does not exist")
    void create_WhenOwnerNotFound_ShouldThrowException() {
        Requests.HostelSave request = new Requests.HostelSave(
                "Green Valley", "Uptown", null, null, null, null, null, null, null, null,
                BigDecimal.ZERO, HostelStatus.ACTIVE, null
        );
        when(ownerRepository.findById(999L)).thenReturn(Optional.empty());

        assertThrows(NotFoundException.class, () -> hostelService.create(999L, request));
        verify(hostelRepository, never()).save(any());
    }

    @Test
    @DisplayName("delete() should remove hostel when owned by requesting owner")
    void delete_ShouldCallRepositoryDelete() {
        when(hostelRepository.findByHostelIdAndOwner_OwnerId(10L, 1L))
                .thenReturn(Optional.of(mockHostel));

        hostelService.delete(1L, 10L);

        verify(hostelRepository).delete(mockHostel);
    }
}
