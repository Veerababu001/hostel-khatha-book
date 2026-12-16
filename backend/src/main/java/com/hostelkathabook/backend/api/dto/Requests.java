package com.hostelkathabook.backend.api.dto;

import com.hostelkathabook.backend.domain.AdmissionStatus;
import com.hostelkathabook.backend.domain.BedStatus;
import com.hostelkathabook.backend.domain.HostelStatus;
import com.hostelkathabook.backend.domain.HostellerStatus;
import com.hostelkathabook.backend.domain.PaymentMethod;
import com.hostelkathabook.backend.domain.RoomStatus;
import com.hostelkathabook.backend.domain.RoomType;
import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PastOrPresent;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.PositiveOrZero;
import jakarta.validation.constraints.Size;
import jakarta.validation.constraints.Min;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

public final class Requests {
    private Requests() { }

    public record Signup(
            @NotBlank @Size(max = 120) String fullName,
            @NotBlank @Email @Size(max = 160) String email,
            @NotBlank @Pattern(regexp = "^\\+?[1-9][0-9]{7,14}$", message = "must be a valid international phone number") String phone,
            @NotBlank @Size(min = 10, max = 72) String password) { }

    public record Login(@NotBlank @Email @Size(max = 160) String email, @NotBlank String password) { }

    public record PasswordResetRequest(@NotBlank @Email @Size(max = 160) String email) { }

    public record PasswordResetConfirm(
            @NotBlank String token,
            @NotBlank @Size(min = 10, max = 72) String password) { }

    public record HostellerImportConfirm(
            @NotEmpty @Size(max = 500) List<@NotNull @Valid HostellerImportEntry> hostellers) { }

    public record HostellerImportEntry(
            @NotBlank @Size(max = 120) String fullName,
            @NotBlank @Pattern(regexp = "^\\+?[1-9][0-9]{7,14}$", message = "must be a valid international phone number") String phone,
            @Email @Size(max = 160) String email) { }

    public record InitialOwnerSetup(
            @NotEmpty @Size(max = 20) List<@NotNull @Valid InitialHostel> hostels,
            @Size(max = 500) List<@NotNull @Valid InitialHosteller> hostellers) { }

    public record InitialHostel(
            @NotBlank @Size(max = 150) String hostelName,
            @NotBlank @Size(max = 255) String location,
            @Size(max = 255) String addressLine,
            @Size(max = 100) String city,
            @NotNull @PositiveOrZero @Digits(integer = 10, fraction = 2) BigDecimal monthlyFoodExpense,
            @NotEmpty @Size(max = 500) List<@NotNull @Valid InitialRoom> rooms) { }

    public record InitialRoom(
            @NotNull @PositiveOrZero @Max(99) Integer floorNumber,
            @NotBlank @Size(max = 80) String floorName,
            @NotBlank @Size(max = 20) String roomNumber,
            @NotNull RoomType roomType,
            @NotNull @PositiveOrZero @Digits(integer = 10, fraction = 2) BigDecimal monthlyRoomExpense,
            @NotEmpty @Size(max = 100) List<@NotBlank @Size(max = 20) String> bedNumbers) { }

    public record InitialHosteller(
            @NotBlank @Size(max = 120) String fullName,
            @NotBlank @Pattern(regexp = "^\\+?[1-9][0-9]{7,14}$", message = "must be a valid international phone number") String phone,
            @Email @Size(max = 160) String email,
            @Size(max = 120) String emergencyContactName,
            @Pattern(regexp = "^$|^\\+?[1-9][0-9]{7,14}$", message = "must be a valid international phone number") String emergencyContactPhone,
            @Size(max = 50) String identityDocumentType,
            @Size(max = 100) String identityDocumentNumber,
            @Min(0) int hostelIndex,
            @NotBlank @Size(max = 20) String roomNumber,
            @NotBlank @Size(max = 20) String bedNumber,
            @NotNull @PastOrPresent LocalDate joiningDate,
            LocalDate expectedVacatingDate,
            @NotNull @PositiveOrZero @Digits(integer = 10, fraction = 2) BigDecimal monthlyFee,
            @NotNull @PositiveOrZero @Digits(integer = 10, fraction = 2) BigDecimal advanceAmount,
            LocalDate nextDueDate,
            @Size(max = 500) String notes) { }

    public record OwnerProfileUpdate(
            @NotBlank @Size(max = 120) String fullName,
            @NotBlank @Email @Size(max = 160) String email,
            @NotBlank @Pattern(regexp = "^\\+?[1-9][0-9]{7,14}$", message = "must be a valid international phone number") String phone) { }

    public record HostelSave(
            @NotBlank @Size(max = 150) String hostelName,
            @NotBlank @Size(max = 255) String location,
            @Size(max = 255) String addressLine,
            @Size(max = 100) String city,
            @Size(max = 255) String addressLine2,
            @Size(max = 20) String pincode,
            @Size(max = 100) String state,
            @Size(max = 100) String country,
            @Size(max = 500) String locationUrl,
            @Size(max = 500) String imageUrl,
            @NotNull @PositiveOrZero @Digits(integer = 10, fraction = 2) BigDecimal monthlyFoodExpense,
            @NotNull HostelStatus status,
            @Pattern(regexp = "^(courtyard|brick|modern)$") String elevationDesign) { }

    public record RoomSave(
            @NotNull @PositiveOrZero @Max(32767) Integer floorNumber,
            @NotBlank @Size(max = 80) String floorName,
            @NotBlank @Size(max = 20) String roomNumber,
            @NotNull RoomType roomType,
            @NotNull @PositiveOrZero @Digits(integer = 10, fraction = 2) BigDecimal monthlyRoomExpense,
            @PositiveOrZero @Digits(integer = 4, fraction = 2) BigDecimal layoutX,
            @PositiveOrZero @Digits(integer = 4, fraction = 2) BigDecimal layoutY,
            @DecimalMin(value = "0.01") @Digits(integer = 4, fraction = 2) BigDecimal layoutWidth,
            @DecimalMin(value = "0.01") @Digits(integer = 4, fraction = 2) BigDecimal layoutHeight,
            @NotNull RoomStatus status) { }

    public record BedSave(@NotBlank @Size(max = 20) String bedNumber,
                          @NotNull BedStatus status,
                          @Size(max = 500) String notes) { }

    public record HostellerSave(
            @NotBlank @Size(max = 120) String fullName,
            @NotBlank @Pattern(regexp = "^\\+?[1-9][0-9]{7,14}$", message = "must be a valid international phone number") String phone,
            @Email @Size(max = 160) String email,
            @Size(max = 500) String profileImageUrl,
            @Size(max = 120) String emergencyContactName,
            @Pattern(regexp = "^$|^\\+?[1-9][0-9]{7,14}$", message = "must be a valid international phone number") String emergencyContactPhone,
            @Size(max = 50) String identityDocumentType,
            @Size(max = 100) String identityDocumentNumber,
            @NotNull HostellerStatus status) { }

    public record AdmissionCreate(
            @NotNull Long hostellerId,
            @NotNull Long bedId,
            @NotNull @PastOrPresent LocalDate joiningDate,
            LocalDate expectedVacatingDate,
            @NotNull @PositiveOrZero @Digits(integer = 10, fraction = 2) BigDecimal monthlyFee,
            @NotNull @PositiveOrZero @Digits(integer = 10, fraction = 2) BigDecimal advanceAmount,
            LocalDate nextDueDate,
            @Size(max = 500) String notes) { }

    public record AdmissionStatusChange(@NotNull AdmissionStatus status,
                                        LocalDate expectedVacatingDate,
                                        @PastOrPresent LocalDate actualVacatingDate,
                                        @Size(max = 500) String notes) { }

    public record BillingCycleCreate(@NotNull LocalDate billingPeriod,
                                     @NotNull LocalDate dueDate) { }

    public record PaymentCreate(
            @NotNull @DecimalMin(value = "0.01") @Digits(integer = 10, fraction = 2) BigDecimal amount,
            @NotNull @PastOrPresent LocalDate paymentDate,
            @NotNull PaymentMethod paymentMethod,
            @Size(max = 120) String referenceNumber,
            @Size(max = 500) String notes) { }

    public record ExpenseCreate(
            @NotBlank @Size(max = 50) String category,
            @NotBlank @Size(max = 255) String description,
            @NotNull @DecimalMin(value = "0.01") @Digits(integer = 10, fraction = 2) BigDecimal amount,
            @NotNull @PastOrPresent LocalDate expenseDate,
            @Size(max = 120) String referenceNumber) { }

    public record HistoricalTurnoverSave(
            @NotNull @PositiveOrZero @Digits(integer = 10, fraction = 2) BigDecimal amount) { }
}
