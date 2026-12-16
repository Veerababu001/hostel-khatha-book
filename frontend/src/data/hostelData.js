const tenant = (name, phone, joined, vacates, fee, paymentStatus, dues, nextDue) => ({
  name, phone, joined, vacates, fee, paymentStatus, dues, nextDue,
  avatar: `https://i.pravatar.cc/96?u=${encodeURIComponent(name)}`,
});

export const hostels = [
  {
    id: 'maple-house', name: 'Maple House', location: 'Koramangala, Bengaluru', image: 'https://images.unsplash.com/photo-1560185008-b033106af5c3?auto=format&fit=crop&w=1000&q=80',
    floors: [
      { id: 'ground', name: 'Ground Floor', shortName: 'Ground', rooms: [
        { id: '101', number: '101', type: '4-bed mixed', x: 7, y: 15, w: 24, h: 30, beds: [
          { id: 'B1', status: 'occupied', tenant: tenant('Aarav Mehta', '+91 98765 21001', '12 Jan 2025', '11 Jan 2026', '₹18,500', 'Paid', 0, '01 Dec 2025') },
          { id: 'B2', status: 'overdue', tenant: tenant('Rohan Shah', '+91 98765 21002', '03 Mar 2025', '02 Mar 2026', '₹18,500', 'Pending', 3700, '01 Nov 2025') },
          { id: 'B3', status: 'available' }, { id: 'B4', status: 'maintenance' },
        ] },
        { id: '102', number: '102', type: '3-bed female', x: 36, y: 15, w: 21, h: 30, beds: [
          { id: 'B1', status: 'occupied', tenant: tenant('Ishita Rao', '+91 98765 21003', '22 Jul 2025', '21 Jan 2026', '₹19,500', 'Paid', 0, '01 Dec 2025') },
          { id: 'B2', status: 'vacating', tenant: tenant('Nisha Menon', '+91 98765 21004', '18 Feb 2025', '30 Nov 2025', '₹19,500', 'Paid', 0, '01 Nov 2025') },
          { id: 'B3', status: 'available' },
        ] },
        { id: '103', number: '103', type: '2-bed private', x: 63, y: 15, w: 17, h: 30, beds: [
          { id: 'B1', status: 'occupied', tenant: tenant('Vikram Joshi', '+91 98765 21005', '06 Aug 2025', '05 Aug 2026', '₹24,000', 'Paid', 0, '01 Dec 2025') },
          { id: 'B2', status: 'available' },
        ] },
        { id: '104', number: '104', type: '4-bed mixed', x: 7, y: 55, w: 24, h: 29, beds: [{ id: 'B1', status: 'occupied', tenant: tenant('Kabir Singh', '+91 98765 21006', '11 May 2025', '10 May 2026', '₹18,500', 'Paid', 0, '01 Dec 2025') }, { id: 'B2', status: 'overdue', tenant: tenant('Neil Joseph', '+91 98765 21007', '09 Sep 2025', '08 Mar 2026', '₹18,500', 'Pending', 18500, '01 Nov 2025') }, { id: 'B3', status: 'available' }, { id: 'B4', status: 'available' }] },
        { id: '105', number: '105', type: '3-bed female', x: 36, y: 55, w: 21, h: 29, beds: [{ id: 'B1', status: 'occupied', tenant: tenant('Tara Iyer', '+91 98765 21008', '01 Jun 2025', '31 May 2026', '₹19,500', 'Paid', 0, '01 Dec 2025') }, { id: 'B2', status: 'occupied', tenant: tenant('Sana Khan', '+91 98765 21009', '21 Apr 2025', '20 Apr 2026', '₹19,500', 'Paid', 0, '01 Dec 2025') }, { id: 'B3', status: 'available' }] },
      ] },
      { id: 'first', name: 'First Floor', shortName: 'First', rooms: [
        { id: '201', number: '201', type: '4-bed mixed', x: 7, y: 15, w: 24, h: 30, beds: [{ id: 'B1', status: 'occupied', tenant: tenant('Arjun Nair', '+91 98765 22001', '10 Jan 2025', '09 Jan 2026', '₹18,500', 'Paid', 0, '01 Dec 2025') }, { id: 'B2', status: 'available' }, { id: 'B3', status: 'occupied', tenant: tenant('Dev Patel', '+91 98765 22002', '10 Aug 2025', '09 Feb 2026', '₹18,500', 'Paid', 0, '01 Dec 2025') }, { id: 'B4', status: 'available' }] },
        { id: '202', number: '202', type: '3-bed female', x: 36, y: 15, w: 21, h: 30, beds: [{ id: 'B1', status: 'occupied', tenant: tenant('Maya Das', '+91 98765 22003', '12 Feb 2025', '11 Feb 2026', '₹19,500', 'Paid', 0, '01 Dec 2025') }, { id: 'B2', status: 'available' }, { id: 'B3', status: 'overdue', tenant: tenant('Ananya Roy', '+91 98765 22004', '03 Jul 2025', '02 Jan 2026', '₹19,500', 'Pending', 5200, '01 Nov 2025') }] },
        { id: '203', number: '203', type: '2-bed private', x: 63, y: 15, w: 17, h: 30, beds: [{ id: 'B1', status: 'available' }, { id: 'B2', status: 'available' }] },
        { id: '204', number: '204', type: '4-bed mixed', x: 7, y: 55, w: 24, h: 29, beds: [{ id: 'B1', status: 'occupied', tenant: tenant('Meera Kapoor', '+91 98765 22005', '20 Mar 2025', '19 Mar 2026', '₹18,500', 'Paid', 0, '01 Dec 2025') }, { id: 'B2', status: 'vacating', tenant: tenant('Aditya Bose', '+91 98765 22006', '15 Jan 2025', '18 Nov 2025', '₹18,500', 'Paid', 0, '01 Nov 2025') }, { id: 'B3', status: 'available' }, { id: 'B4', status: 'available' }] },
        { id: '205', number: '205', type: '3-bed female', x: 36, y: 55, w: 21, h: 29, beds: [{ id: 'B1', status: 'occupied', tenant: tenant('Pooja Reddy', '+91 98765 22007', '02 Apr 2025', '01 Apr 2026', '₹19,500', 'Paid', 0, '01 Dec 2025') }, { id: 'B2', status: 'occupied', tenant: tenant('Diya Jain', '+91 98765 22008', '14 Sep 2025', '13 Mar 2026', '₹19,500', 'Paid', 0, '01 Dec 2025') }, { id: 'B3', status: 'available' }] },
      ] },
      { id: 'second', name: 'Second Floor', shortName: 'Second', rooms: [] },
    ],
  },
  { id: 'cedar-courtyard', name: 'Cedar Courtyard', location: 'Indiranagar, Bengaluru', image: 'https://images.unsplash.com/photo-1555854877-bab0e564b8d5?auto=format&fit=crop&w=1000&q=80', floors: [{ id: 'ground', name: 'Ground Floor', shortName: 'Ground', rooms: [{ id: '101', number: '101', type: '4-bed mixed', x: 7, y: 15, w: 24, h: 30, beds: [{ id: 'B1', status: 'occupied', tenant: tenant('Riya Sen', '+91 98765 31001', '12 Jun 2025', '11 Jun 2026', '₹17,500', 'Paid', 0, '01 Dec 2025') }, { id: 'B2', status: 'available' }, { id: 'B3', status: 'available' }, { id: 'B4', status: 'occupied', tenant: tenant('Akhil Kumar', '+91 98765 31002', '12 Jun 2025', '11 Dec 2025', '₹17,500', 'Pending', 3500, '01 Nov 2025') }] }, { id: '102', number: '102', type: '3-bed female', x: 36, y: 15, w: 21, h: 30, beds: [{ id: 'B1', status: 'available' }, { id: 'B2', status: 'available' }, { id: 'B3', status: 'occupied', tenant: tenant('Sia Thomas', '+91 98765 31003', '20 Jul 2025', '19 Jan 2026', '₹18,500', 'Paid', 0, '01 Dec 2025') }] }] }] },
];

export const statusLabels = { occupied: 'Occupied', available: 'Available', vacating: 'Vacating soon', overdue: 'Payment overdue', maintenance: 'Unavailable' };

export const getTotals = () => hostels.reduce((totals, hostel) => {
  hostel.floors.forEach((floor) => floor.rooms.forEach((room) => room.beds.forEach((bed) => {
    totals.rooms += 1 / room.beds.length;
    totals.beds += 1;
    if (bed.status === 'occupied' || bed.status === 'vacating') totals.occupied += 1;
    if (bed.status === 'available') totals.available += 1;
    if (bed.status === 'vacating') totals.vacating += 1;
    if (bed.tenant?.dues) totals.dues += bed.tenant.dues;
  })));
  totals.floors += hostel.floors.length;
  return totals;
}, { floors: 0, rooms: 0, beds: 0, occupied: 0, available: 0, vacating: 0, dues: 0 });
