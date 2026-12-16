package com.hostelkathabook.backend.persistence;

import com.hostelkathabook.backend.domain.HistoricalTurnover;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;

public interface HistoricalTurnoverRepository extends JpaRepository<HistoricalTurnover, Long> {
    List<HistoricalTurnover> findAllByHostel_HostelIdAndHostel_Owner_OwnerIdOrderByTurnoverYearDesc(
            Long hostelId, Long ownerId);

    Optional<HistoricalTurnover> findByHostel_HostelIdAndTurnoverYear(Long hostelId, Integer turnoverYear);

    @Query("select coalesce(sum(t.amount), 0.00) from HistoricalTurnover t "
            + "where t.hostel.hostelId = :hostelId and t.hostel.owner.ownerId = :ownerId "
            + "and t.turnoverYear between :fromYear and :toYear")
    BigDecimal sumOwnedTurnover(@Param("hostelId") Long hostelId,
                                @Param("ownerId") Long ownerId,
                                @Param("fromYear") int fromYear,
                                @Param("toYear") int toYear);

    @Query("select coalesce(sum(t.amount), 0.00) from HistoricalTurnover t "
            + "where t.hostel.hostelId = :hostelId and t.turnoverYear between :fromYear and :toYear")
    BigDecimal sumHostelTurnover(@Param("hostelId") Long hostelId,
                                 @Param("fromYear") int fromYear,
                                 @Param("toYear") int toYear);
}
