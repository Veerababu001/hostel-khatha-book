export const financialOverview = [
  {
    hostelId: 'maple-house', hostelName: 'Maple House', location: 'Koramangala, Bengaluru', month: 'November 2026', revenue: 486000, foodExpenses: 68200, occupancy: 82,
    floors: [
      { name: 'Ground Floor', revenue: 218000, paymentDue: 18500, occupancy: 84, rooms: [{ room: '101', revenue: 74000, paymentDue: 0 }, { room: '102', revenue: 58500, paymentDue: 3700 }, { room: '103', revenue: 24000, paymentDue: 0 }, { room: '104', revenue: 61500, paymentDue: 14800 }] },
      { name: 'First Floor', revenue: 268000, paymentDue: 5200, occupancy: 80, rooms: [{ room: '201', revenue: 55500, paymentDue: 0 }, { room: '202', revenue: 58500, paymentDue: 5200 }, { room: '203', revenue: 48000, paymentDue: 0 }, { room: '204', revenue: 74000, paymentDue: 0 }, { room: '205', revenue: 32000, paymentDue: 0 }] },
    ],
  },
  {
    hostelId: 'cedar-courtyard', hostelName: 'Cedar Courtyard', location: 'Indiranagar, Bengaluru', month: 'November 2026', revenue: 172000, foodExpenses: 28700, occupancy: 67,
    floors: [{ name: 'Ground Floor', revenue: 172000, paymentDue: 3500, occupancy: 67, rooms: [{ room: '101', revenue: 70000, paymentDue: 3500 }, { room: '102', revenue: 37000, paymentDue: 0 }] }],
  },
];

export const financialTotals = financialOverview.reduce((totals, hostel) => ({
  revenue: totals.revenue + hostel.revenue,
  foodExpenses: totals.foodExpenses + hostel.foodExpenses,
  paymentDue: totals.paymentDue + hostel.floors.reduce((floorTotal, floor) => floorTotal + floor.paymentDue, 0),
}), { revenue: 0, foodExpenses: 0, paymentDue: 0 });
