package com.hostelkathabook.backend.persistence;

import com.hostelkathabook.backend.domain.Expense;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

public interface ExpenseRepository extends JpaRepository<Expense, Long> {
    List<Expense> findAllByHostel_HostelIdAndHostel_Owner_OwnerIdAndExpenseDateBetweenOrderByExpenseDateDesc(
            Long hostelId, Long ownerId, LocalDate from, LocalDate to);

    Optional<Expense> findByExpenseIdAndHostel_HostelIdAndHostel_Owner_OwnerId(Long expenseId, Long hostelId, Long ownerId);

    @Query("select coalesce(sum(e.amount), 0.00) from Expense e where e.hostel.hostelId = :hostelId and e.hostel.owner.ownerId = :ownerId and e.expenseDate between :fromDate and :toDate")
    BigDecimal sumOwnedExpenses(@Param("hostelId") Long hostelId,
                                @Param("ownerId") Long ownerId,
                                @Param("fromDate") LocalDate fromDate,
                                @Param("toDate") LocalDate toDate);

    @Query("select coalesce(sum(e.amount), 0.00) from Expense e where e.hostel.hostelId = :hostelId and e.expenseDate between :fromDate and :toDate")
    BigDecimal sumHostelExpenses(@Param("hostelId") Long hostelId,
                                 @Param("fromDate") LocalDate fromDate,
                                 @Param("toDate") LocalDate toDate);

    @Query("select coalesce(sum(e.amount), 0.00) from Expense e where e.hostel.hostelId = :hostelId and e.category = :category and e.expenseDate between :fromDate and :toDate")
    BigDecimal sumHostelExpensesByCategory(@Param("hostelId") Long hostelId,
                                           @Param("category") String category,
                                           @Param("fromDate") LocalDate fromDate,
                                           @Param("toDate") LocalDate toDate);
}
