package com.hostelkathabook.backend.database;

import com.hostelkathabook.backend.domain.Hostel;
import com.hostelkathabook.backend.domain.HostelStatus;
import com.hostelkathabook.backend.domain.Owner;
import com.hostelkathabook.backend.persistence.HostelRepository;
import com.hostelkathabook.backend.persistence.OwnerRepository;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;

@SpringBootTest
@Transactional
class HostelRepositoryIT {

    @Autowired
    private HostelRepository hostelRepository;

    @Autowired
    private OwnerRepository ownerRepository;

    @Test
    @DisplayName("Verify Database Connection, Insert, and Fetch")
    void testCreateAndFetchHostel() {
        // 1. Arrange & Insert test Owner using OwnerRepository
        Owner owner = new Owner("DB Tester", "dbtest@example.com", "+1987654321", "secret123");
        owner = ownerRepository.save(owner);

        Hostel hostel = new Hostel(owner, "North Star Hostel", "North Zone", "Lane 2", "Capital", null, BigDecimal.valueOf(4500), HostelStatus.ACTIVE);

        // 2. Act: Insert into database
        Hostel saved = hostelRepository.save(hostel);

        // 3. Assert: Fetch from database
        Optional<Hostel> fetched = hostelRepository.findById(saved.getHostelId());
        assertThat(fetched).isPresent();
        assertThat(fetched.get().getHostelName()).isEqualTo("North Star Hostel");
        assertThat(fetched.get().getOwner().getOwnerId()).isEqualTo(owner.getOwnerId());
    }

    @Test
    @DisplayName("Verify Database Alter / Update")
    void testAlterHostel() {
        Owner owner = ownerRepository.save(
                new Owner("Alter Owner", "alter@example.com", "+1987654322", "secret123")
        );
        Hostel hostel = hostelRepository.save(
                new Hostel(owner, "Old Hostel Name", "Old Area", null, null, null, BigDecimal.valueOf(2000), HostelStatus.ACTIVE)
        );

        // Alter fields
        hostel.setHostelName("Updated Hostel Name");
        hostel.setStatus(HostelStatus.INACTIVE);
        hostelRepository.save(hostel);

        // Verify altered state
        Hostel updated = hostelRepository.findById(hostel.getHostelId()).orElseThrow();
        assertThat(updated.getHostelName()).isEqualTo("Updated Hostel Name");
        assertThat(updated.getStatus()).isEqualTo(HostelStatus.INACTIVE);
    }

    @Test
    @DisplayName("Verify Database Custom Query (Find by Hostel ID and Owner ID)")
    void testFindByHostelIdAndOwnerId() {
        Owner owner1 = ownerRepository.save(new Owner("Owner 1", "o1@example.com", "+1111111111", "pw1"));
        Owner owner2 = ownerRepository.save(new Owner("Owner 2", "o2@example.com", "+2222222222", "pw2"));

        Hostel hostel1 = hostelRepository.save(
                new Hostel(owner1, "Hostel One", "City Center", null, null, null, BigDecimal.valueOf(1000), HostelStatus.ACTIVE)
        );

        // Fetch with matching owner -> Should succeed
        Optional<Hostel> found = hostelRepository.findByHostelIdAndOwner_OwnerId(hostel1.getHostelId(), owner1.getOwnerId());
        assertThat(found).isPresent();

        // Fetch with different owner -> Should NOT find (Owner isolation check)
        Optional<Hostel> notFound = hostelRepository.findByHostelIdAndOwner_OwnerId(hostel1.getHostelId(), owner2.getOwnerId());
        assertThat(notFound).isEmpty();
    }

    @Test
    @DisplayName("Verify Database Delete")
    void testDeleteHostel() {
        Owner owner = ownerRepository.save(
                new Owner("Delete Owner", "del@example.com", "+1987654323", "secret123")
        );
        Hostel hostel = hostelRepository.save(
                new Hostel(owner, "To Be Deleted", "Area X", null, null, null, BigDecimal.ZERO, HostelStatus.ACTIVE)
        );
        Long id = hostel.getHostelId();

        // Act: Delete from database
        hostelRepository.delete(hostel);

        // Assert: Record no longer exists
        Optional<Hostel> deleted = hostelRepository.findById(id);
        assertThat(deleted).isEmpty();
    }
}
