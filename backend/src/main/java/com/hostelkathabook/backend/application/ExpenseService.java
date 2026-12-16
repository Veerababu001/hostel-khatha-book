package com.hostelkathabook.backend.application;

import com.hostelkathabook.backend.api.dto.Requests;
import com.hostelkathabook.backend.api.dto.ResponseMapper;
import com.hostelkathabook.backend.api.dto.Responses;
import com.hostelkathabook.backend.common.BadRequestException;
import com.hostelkathabook.backend.common.NotFoundException;
import com.hostelkathabook.backend.domain.Expense;
import com.hostelkathabook.backend.domain.Hostel;
import com.hostelkathabook.backend.persistence.ExpenseRepository;
import com.hostelkathabook.backend.persistence.HistoricalTurnoverRepository;
import com.hostelkathabook.backend.persistence.AdmissionRepository;
import com.hostelkathabook.backend.persistence.PaymentRepository;
import com.hostelkathabook.backend.persistence.RoomRepository;
import com.hostelkathabook.backend.application.BillingService;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

@Service
public class ExpenseService {
    private final ExpenseRepository expenses;
    private final HostelService hostelService;
    private final AdmissionRepository admissions;
    private final PaymentRepository payments;
    private final RoomRepository rooms;
    private final BillingService billingService;
    private final HistoricalTurnoverRepository historicalTurnovers;

    public ExpenseService(ExpenseRepository expenses, HostelService hostelService, AdmissionRepository admissions,
                          PaymentRepository payments, RoomRepository rooms, BillingService billingService,
                          HistoricalTurnoverRepository historicalTurnovers) {
        this.expenses = expenses;
        this.hostelService = hostelService;
        this.admissions = admissions;
        this.payments = payments;
        this.rooms = rooms;
        this.billingService = billingService;
        this.historicalTurnovers = historicalTurnovers;
    }

    @Transactional(readOnly = true)
    public List<Responses.ExpenseView> list(Long ownerId, Long hostelId, LocalDate from, LocalDate to) {
        DateRange range = range(from, to);
        hostelService.requireOwnedHostel(ownerId, hostelId);
        return expenses.findAllByHostel_HostelIdAndHostel_Owner_OwnerIdAndExpenseDateBetweenOrderByExpenseDateDesc(
                        hostelId, ownerId, range.from(), range.to()).stream()
                .map(ResponseMapper::expense).toList();
    }

    @Transactional
    public Responses.ExpenseView create(Long ownerId, Long hostelId, Requests.ExpenseCreate request) {
        Hostel hostel = hostelService.requireOwnedHostel(ownerId, hostelId);
        Expense expense = new Expense(hostel, request.category().trim(), request.description().trim(),
                request.amount(), request.expenseDate(), trimToNull(request.referenceNumber()));
        return ResponseMapper.expense(expenses.save(expense));
    }

    @Transactional
    public Responses.ExpenseView update(Long ownerId, Long hostelId, Long expenseId, Requests.ExpenseCreate request) {
        Expense expense = requireOwnedExpense(ownerId, hostelId, expenseId);
        expense.setCategory(request.category().trim());
        expense.setDescription(request.description().trim());
        expense.setAmount(request.amount());
        expense.setExpenseDate(request.expenseDate());
        expense.setReferenceNumber(trimToNull(request.referenceNumber()));
        return ResponseMapper.expense(expense);
    }

    @Transactional
    public void delete(Long ownerId, Long hostelId, Long expenseId) {
        expenses.delete(requireOwnedExpense(ownerId, hostelId, expenseId));
    }

    @Transactional
    public Responses.FinancialSummaryView summary(Long ownerId, Long hostelId, LocalDate from, LocalDate to) {
        DateRange range = range(from, to);
        Hostel hostel = hostelService.requireOwnedHostel(ownerId, hostelId);
        billingService.refreshHostelState(ownerId, hostelId);
        BigDecimal collectedIncome = payments.sumOwnedPayments(hostelId, ownerId, range.from(), range.to())
                // Older billing cycles kept collected amounts on the cycle before payment events were
                // recorded separately. Include those amounts only when the cycle has no ledger rows.
                .add(payments.sumOwnedLegacyCollected(hostelId, ownerId, range.from(), range.to()))
                .add(historicalTurnovers.sumOwnedTurnover(hostelId, ownerId,
                        firstFullyIncludedYear(range.from()), lastFullyIncludedYear(range.to())));
        BigDecimal recordedExpenses = expenses.sumOwnedExpenses(hostelId, ownerId, range.from(), range.to());
        BigDecimal outstanding = admissions.findAllOwnedByHostel(hostelId, ownerId).stream()
                .map(admission -> admission.getOutstandingDue() == null
                        ? BigDecimal.ZERO : admission.getOutstandingDue())
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal recurring = hostel.getMonthlyFoodExpense()
                .add(rooms.sumRecurringRoomExpenses(hostelId, ownerId));
        List<Responses.ExpenseView> expenseDetails = expenses
                .findAllByHostel_HostelIdAndHostel_Owner_OwnerIdAndExpenseDateBetweenOrderByExpenseDateDesc(
                        hostelId, ownerId, range.from(), range.to()).stream()
                .map(ResponseMapper::expense).toList();
        return new Responses.FinancialSummaryView(hostelId, range.from(), range.to(), collectedIncome,
                recordedExpenses, outstanding, recurring, collectedIncome.subtract(recordedExpenses), expenseDetails);
    }

    private Expense requireOwnedExpense(Long ownerId, Long hostelId, Long expenseId) {
        return expenses.findByExpenseIdAndHostel_HostelIdAndHostel_Owner_OwnerId(expenseId, hostelId, ownerId)
                .orElseThrow(() -> new NotFoundException("Expense was not found."));
    }

    private static DateRange range(LocalDate from, LocalDate to) {
        LocalDate today = LocalDate.now();
        LocalDate end = to == null ? today : to;
        LocalDate start = from == null ? end.withDayOfMonth(1) : from;
        if (start.isAfter(end)) {
            throw new BadRequestException("INVALID_DATE_RANGE", "The from date must be on or before the to date.");
        }
        return new DateRange(start, end);
    }

    private static String trimToNull(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }

    private static int firstFullyIncludedYear(LocalDate from) {
        int year = from.getYear();
        return from.isAfter(LocalDate.of(year, 1, 1)) ? year + 1 : year;
    }

    private static int lastFullyIncludedYear(LocalDate to) {
        int year = to.getYear();
        return to.isBefore(LocalDate.of(year, 12, 31)) ? year - 1 : year;
    }

    private record DateRange(LocalDate from, LocalDate to) { }
}
