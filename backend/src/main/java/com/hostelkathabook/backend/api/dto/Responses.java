package com.hostelkathabook.backend.api.dto;

import com.hostelkathabook.backend.domain.AdmissionStatus;
import com.hostelkathabook.backend.domain.BedStatus;
import com.hostelkathabook.backend.domain.BillingStatus;
import com.hostelkathabook.backend.domain.HostelStatus;
import com.hostelkathabook.backend.domain.HostellerStatus;
import com.hostelkathabook.backend.domain.OwnerStatus;
import com.hostelkathabook.backend.domain.PaymentMethod;
import com.hostelkathabook.backend.domain.PaymentStatus;
import com.hostelkathabook.backend.domain.RoomStatus;
import com.hostelkathabook.backend.domain.RoomType;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

public final class Responses {
    private Responses() { }

    public record OwnerView(Long ownerId, String fullName, String email, String phone, OwnerStatus status) { }
    public record AuthView(String accessToken, String tokenType, long expiresInSeconds, OwnerView owner) { }
    public record HostelView(Long hostelId, String hostelName, String location, String addressLine,
                             String city, String addressLine2, String pincode, String state, String country,
                             String locationUrl, String imageUrl, BigDecimal monthlyFoodExpense, HostelStatus status,
                             String elevationDesign) { }
    public record RoomView(Long roomId, Long hostelId, Integer floorNumber, String floorName, String roomNumber,
                           RoomType roomType, BigDecimal monthlyRoomExpense, BigDecimal layoutX, BigDecimal layoutY,
                           BigDecimal layoutWidth, BigDecimal layoutHeight, RoomStatus status, long bedCount) { }
    public record BedView(Long bedId, Long roomId, String roomNumber, String bedNumber, BedStatus status, String notes) { }
    public record HostellerView(Long hostellerId, String fullName, String phone, String email, String profileImageUrl,
                                String emergencyContactName, String emergencyContactPhone, String identityDocumentType,
                                String identityDocumentNumber, HostellerStatus status) { }
    public record HostellerImportRow(int rowNumber, String fullName, String phone, String email,
                                     String roomNumber, List<String> issues) { }
    public record HostellerImportPreview(String sourceType, List<HostellerImportRow> rows, List<String> warnings) { }
    public record HostellerImportResult(int importedCount, List<HostellerView> hostellers) { }
    public record AdmissionView(Long admissionId, Long hostellerId, String hostellerName, Long bedId,
                                String roomNumber, String bedNumber, AdmissionStatus status, LocalDate joiningDate,
                                LocalDate expectedVacatingDate, LocalDate actualVacatingDate, BigDecimal monthlyFee,
                                BigDecimal advanceAmount, BigDecimal outstandingDue, LocalDate nextDueDate,
                                PaymentStatus paymentStatus, String notes) { }
    public record BillingCycleView(Long billingCycleId, Long admissionId, LocalDate billingPeriod, LocalDate dueDate,
                                   BigDecimal amount, BigDecimal amountPaid, BigDecimal balance, BillingStatus status) { }
    public record PaymentView(Long paymentId, Long billingCycleId, BigDecimal amount, LocalDate paymentDate,
                              PaymentMethod paymentMethod, String referenceNumber, String notes) { }
    public record ExpenseView(Long expenseId, Long hostelId, String category, String description,
                              BigDecimal amount, LocalDate expenseDate, String referenceNumber) { }
    public record HistoricalTurnoverView(Long historicalTurnoverId, Long hostelId, Integer year, BigDecimal amount) { }
    public record HostelStructureImportPreview(String sourceType, String hostelName, String location,
                                               String addressLine, String city, BigDecimal monthlyFoodExpense,
                                               List<HostelStructureRoomPreview> rooms, List<String> warnings) { }
    public record HostelStructureRoomPreview(Integer floorNumber, String floorName, String roomNumber,
                                             String roomType, BigDecimal monthlyRoomExpense,
                                             List<String> bedNumbers) { }
    public record HostelBenchmarkView(String city, int peerHostelCount, BigDecimal averageTurnover,
                                      BigDecimal averageExpenses, BigDecimal averageProfit,
                                      BigDecimal averageOccupancyPercent) { }
    public record FinancialSummaryView(Long hostelId, LocalDate fromDate, LocalDate toDate,
                                       BigDecimal collectedIncome, BigDecimal recordedExpenses,
                                       BigDecimal outstandingBalance, BigDecimal monthlyRecurringExpenses,
                                       BigDecimal netCashFlow, List<ExpenseView> expenses) { }
    public record OccupancyView(Long hostelId, long totalRooms, long totalBeds, long occupiedBeds,
                                long availableBeds, long maintenanceBeds, BigDecimal occupancyPercent) { }
}
