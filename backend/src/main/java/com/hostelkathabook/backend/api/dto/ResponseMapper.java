package com.hostelkathabook.backend.api.dto;

import com.hostelkathabook.backend.domain.Admission;
import com.hostelkathabook.backend.domain.Bed;
import com.hostelkathabook.backend.domain.BillingCycle;
import com.hostelkathabook.backend.domain.Expense;
import com.hostelkathabook.backend.domain.Hostel;
import com.hostelkathabook.backend.domain.Hosteller;
import com.hostelkathabook.backend.domain.Owner;
import com.hostelkathabook.backend.domain.Payment;
import com.hostelkathabook.backend.domain.Room;

public final class ResponseMapper {
    private ResponseMapper() { }

    public static Responses.OwnerView owner(Owner owner) {
        return new Responses.OwnerView(owner.getOwnerId(), owner.getFullName(), owner.getEmail(),
                owner.getPhone(), owner.getStatus());
    }

    public static Responses.HostelView hostel(Hostel hostel) {
        return new Responses.HostelView(hostel.getHostelId(), hostel.getHostelName(), hostel.getLocation(),
                hostel.getAddressLine(), hostel.getCity(), hostel.getAddressLine2(), hostel.getPincode(),
                hostel.getState(), hostel.getCountry(), hostel.getLocationUrl(), hostel.getImageUrl(),
                hostel.getMonthlyFoodExpense(), hostel.getStatus(), hostel.getElevationDesign());
    }

    public static Responses.RoomView room(Room room, long bedCount) {
        return new Responses.RoomView(room.getRoomId(), room.getHostel().getHostelId(), room.getFloorNumber(),
                room.getFloorName(), room.getRoomNumber(), room.getRoomType(), room.getMonthlyRoomExpense(),
                room.getLayoutX(), room.getLayoutY(), room.getLayoutWidth(), room.getLayoutHeight(),
                room.getStatus(), bedCount);
    }

    public static Responses.BedView bed(Bed bed) {
        return new Responses.BedView(bed.getBedId(), bed.getRoom().getRoomId(),
                bed.getRoom().getRoomNumber(), bed.getBedNumber(), bed.getStatus(), bed.getNotes());
    }

    public static Responses.HostellerView hosteller(Hosteller hosteller) {
        return new Responses.HostellerView(hosteller.getHostellerId(), hosteller.getFullName(),
                hosteller.getPhone(), hosteller.getEmail(), hosteller.getProfileImageUrl(),
                hosteller.getEmergencyContactName(), hosteller.getEmergencyContactPhone(),
                hosteller.getIdentityDocumentType(), hosteller.getIdentityDocumentNumber(), hosteller.getStatus());
    }

    public static Responses.AdmissionView admission(Admission admission) {
        return new Responses.AdmissionView(admission.getAdmissionId(), admission.getHosteller().getHostellerId(),
                admission.getHosteller().getFullName(), admission.getBed().getBedId(),
                admission.getBed().getRoom().getRoomNumber(), admission.getBed().getBedNumber(),
                admission.getStatus(), admission.getJoiningDate(), admission.getExpectedVacatingDate(),
                admission.getActualVacatingDate(), admission.getMonthlyFee(), admission.getAdvanceAmount(),
                admission.getOutstandingDue(), admission.getNextDueDate(), admission.getPaymentStatus(),
                admission.getNotes());
    }

    public static Responses.BillingCycleView billingCycle(BillingCycle cycle) {
        return new Responses.BillingCycleView(cycle.getBillingCycleId(),
                cycle.getAdmission().getAdmissionId(), cycle.getBillingPeriod(), cycle.getDueDate(),
                cycle.getAmount(), cycle.getAmountPaid(), cycle.getBalance(), cycle.getStatus());
    }

    public static Responses.PaymentView payment(Payment payment) {
        return new Responses.PaymentView(payment.getPaymentId(), payment.getBillingCycle().getBillingCycleId(),
                payment.getAmount(), payment.getPaymentDate(), payment.getPaymentMethod(),
                payment.getReferenceNumber(), payment.getNotes());
    }

    public static Responses.ExpenseView expense(Expense expense) {
        return new Responses.ExpenseView(expense.getExpenseId(), expense.getHostel().getHostelId(),
                expense.getCategory(), expense.getDescription(), expense.getAmount(), expense.getExpenseDate(),
                expense.getReferenceNumber());
    }
}
