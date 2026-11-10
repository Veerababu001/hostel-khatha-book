package com.hostelkathabook.backend.persistence;

import com.hostelkathabook.backend.domain.Hostel;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface HostelRepository extends JpaRepository<Hostel, Long> {
    List<Hostel> findAllByOwner_OwnerIdOrderByHostelName(Long ownerId);
    Optional<Hostel> findByHostelIdAndOwner_OwnerId(Long hostelId, Long ownerId);
    boolean existsByOwner_OwnerIdAndHostelNameIgnoreCase(Long ownerId, String hostelName);
}
