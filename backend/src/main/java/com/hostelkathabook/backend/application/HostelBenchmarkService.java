package com.hostelkathabook.backend.application;

import com.hostelkathabook.backend.api.dto.Responses;
import com.hostelkathabook.backend.common.BadRequestException;
import com.hostelkathabook.backend.domain.BedStatus;
import com.hostelkathabook.backend.domain.Hostel;
import com.hostelkathabook.backend.domain.HostelStatus;
import com.hostelkathabook.backend.persistence.BedRepository;
import com.hostelkathabook.backend.persistence.ExpenseRepository;
import com.hostelkathabook.backend.persistence.HistoricalTurnoverRepository;
import com.hostelkathabook.backend.persistence.HostelRepository;
import com.hostelkathabook.backend.persistence.PaymentRepository;
import com.hostelkathabook.backend.persistence.RoomRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.util.List;

@Service
public class HostelBenchmarkService {
    private final HostelService hostelService;
    private final HostelRepository hostels;
    private final BedRepository beds;
    private final PaymentRepository payments;
    private final ExpenseRepository expenses;
    private final RoomRepository rooms;
    private final HistoricalTurnoverRepository historicalTurnovers;

    public HostelBenchmarkService(HostelService hostelService, HostelRepository hostels, BedRepository beds,
                                 PaymentRepository payments, ExpenseRepository expenses, RoomRepository rooms,
                                 HistoricalTurnoverRepository historicalTurnovers) {
        this.hostelService = hostelService;
        this.hostels = hostels;
        this.beds = beds;
        this.payments = payments;
        this.expenses = expenses;
        this.rooms = rooms;
        this.historicalTurnovers = historicalTurnovers;
    }

    @Transactional(readOnly = true)
    public Responses.HostelBenchmarkView compare(Long ownerId, Long hostelId, LocalDate from, LocalDate to,
                                                  String category) {
        LocalDate end = to == null ? LocalDate.now() : to;
        LocalDate start = from == null ? end.withDayOfMonth(1) : from;
        if (start.isAfter(end)) {
            throw new BadRequestException("INVALID_DATE_RANGE", "The from date must be on or before the to date.");
        }
        Hostel target = hostelService.requireOwnedHostel(ownerId, hostelId);
        String city = target.getCity();
        if (city == null || city.isBlank()) return unavailable(city, 0);

        List<Hostel> peers = hostels.findAllByCityIgnoreCaseAndStatus(city, HostelStatus.ACTIVE).stream()
                .filter(peer -> !peer.getHostelId().equals(hostelId))
                .filter(peer -> !peer.getOwner().getOwnerId().equals(ownerId))
                .toList();
        if (peers.isEmpty()) return unavailable(city, 0);

        BigDecimal turnoverTotal = BigDecimal.ZERO;
        BigDecimal expenseTotal = BigDecimal.ZERO;
        BigDecimal occupancyTotal = BigDecimal.ZERO;
        for (Hostel peer : peers) {
            BigDecimal turnover = payments.sumHostelPayments(peer.getHostelId(), start, end)
                    .add(historicalTurnovers.sumHostelTurnover(peer.getHostelId(), firstFullYear(start), lastFullYear(end)));
            BigDecimal expense;
            if (category == null || category.isBlank() || "all".equalsIgnoreCase(category)) {
                expense = expenses.sumHostelExpenses(peer.getHostelId(), start, end)
                        .add(recurringForRange(peer.getMonthlyFoodExpense()
                                .add(rooms.sumHostelRecurringRoomExpenses(peer.getHostelId())), start, end));
            } else if ("Recurring hostel and room costs".equals(category)) {
                expense = recurringForRange(peer.getMonthlyFoodExpense()
                        .add(rooms.sumHostelRecurringRoomExpenses(peer.getHostelId())), start, end);
            } else {
                expense = expenses.sumHostelExpensesByCategory(peer.getHostelId(), category, start, end);
            }
            List<com.hostelkathabook.backend.domain.Bed> hostelBeds = beds.findAllByHostel(peer.getHostelId());
            long occupiedBeds = hostelBeds.stream().filter(bed -> bed.getStatus() == BedStatus.OCCUPIED
                    || bed.getStatus() == BedStatus.VACATING_SOON
                    || bed.getStatus() == BedStatus.PAYMENT_OVERDUE).count();
            BigDecimal occupancy = hostelBeds.isEmpty() ? BigDecimal.ZERO
                    : BigDecimal.valueOf(occupiedBeds).multiply(BigDecimal.valueOf(100))
                    .divide(BigDecimal.valueOf(hostelBeds.size()), 2, RoundingMode.HALF_UP);
            turnoverTotal = turnoverTotal.add(turnover);
            expenseTotal = expenseTotal.add(expense);
            occupancyTotal = occupancyTotal.add(occupancy);
        }
        BigDecimal divisor = BigDecimal.valueOf(peers.size());
        BigDecimal averageTurnover = turnoverTotal.divide(divisor, 2, RoundingMode.HALF_UP);
        BigDecimal averageExpenses = expenseTotal.divide(divisor, 2, RoundingMode.HALF_UP);
        BigDecimal averageProfit = averageTurnover.subtract(averageExpenses);
        BigDecimal averageOccupancy = occupancyTotal.divide(divisor, 2, RoundingMode.HALF_UP);
        return new Responses.HostelBenchmarkView(city, peers.size(), averageTurnover,
                averageExpenses, averageProfit, averageOccupancy);
    }

    private static Responses.HostelBenchmarkView unavailable(String city, int count) {
        return new Responses.HostelBenchmarkView(city, count, null, null, null, null);
    }

    private static int firstFullYear(LocalDate from) {
        int year = from.getYear();
        return from.isAfter(LocalDate.of(year, 1, 1)) ? year + 1 : year;
    }

    private static int lastFullYear(LocalDate to) {
        int year = to.getYear();
        return to.isBefore(LocalDate.of(year, 12, 31)) ? year - 1 : year;
    }

    private static BigDecimal recurringForRange(BigDecimal monthlyAmount, LocalDate from, LocalDate to) {
        BigDecimal total = BigDecimal.ZERO;
        for (LocalDate day = from; !day.isAfter(to); day = day.plusDays(1)) {
            int daysInMonth = day.lengthOfMonth();
            total = total.add(monthlyAmount.divide(BigDecimal.valueOf(daysInMonth), 8, RoundingMode.HALF_UP));
        }
        return total;
    }
}
