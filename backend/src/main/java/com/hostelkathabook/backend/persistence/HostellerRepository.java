package com.hostelkathabook.backend.persistence;

import com.hostelkathabook.backend.domain.Hosteller;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface HostellerRepository extends JpaRepository<Hosteller, Long> {
    List<Hosteller> findAllByOwner_OwnerIdOrderByFullName(Long ownerId);
    Optional<Hosteller> findByHostellerIdAndOwner_OwnerId(Long hostellerId, Long ownerId);
    boolean existsByOwner_OwnerIdAndPhone(Long ownerId, String phone);
}
