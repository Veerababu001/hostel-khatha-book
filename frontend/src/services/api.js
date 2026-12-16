/**
 * API Service for Hostel Katha Book Presentation Tier
 * Connects to Spring Boot backend (/api/v1) with fallback to sample presentation data.
 */
import { hostels as mockHostels } from '../data/hostelData';
import { financialOverview as mockFinancialOverview, financialTotals as mockFinancialTotals } from '../data/financialData';

const API_BASE = '/api/v1';

const getAuthHeaders = () => {
  const token = localStorage.getItem('hkb_token');
  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
};

export const authService = {
  async login(email, password) {
    let response;
    try {
      response = await fetch(`${API_BASE}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
    } catch {
      return mockLogin(email);
    }
    if (response.status >= 500) return mockLogin(email);
    if (!response.ok) throw new Error('Email or password is incorrect.');
    const data = await response.json();
    if (data.accessToken) {
      localStorage.setItem('hkb_token', data.accessToken);
      localStorage.setItem('hkb_owner', JSON.stringify(data.owner || {}));
    }
    return data;
  },

  async signup(profile) {
    let response;
    try {
      response = await fetch(`${API_BASE}/auth/signup`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(profile),
      });
    } catch {
      return mockSignup(profile);
    }
    if (response.status >= 500) return mockSignup(profile);
    if (!response.ok) throw new Error('Could not create this account. Check the details and try again.');
    const data = await response.json();
    if (data.accessToken) {
      localStorage.setItem('hkb_token', data.accessToken);
      localStorage.setItem('hkb_owner', JSON.stringify(data.owner || {}));
    }
    return data;
  },

  async getMe() {
    try {
      const response = await fetch(`${API_BASE}/auth/me`, { headers: getAuthHeaders() });
      if (!response.ok) throw new Error('Not authenticated');
      return await response.json();
    } catch {
      const saved = localStorage.getItem('hkb_owner');
      return saved ? JSON.parse(saved) : { fullName: 'Vivek Kumar', email: 'vivek.kumar@example.com' };
    }
  },

  logout() {
    localStorage.removeItem('hkb_token');
    localStorage.removeItem('hkb_owner');
  },

  async updateProfile(profile) {
    if (!localStorage.getItem('hkb_token') || localStorage.getItem('hkb_token') === 'mock-jwt-token') {
      const owner = { ...JSON.parse(localStorage.getItem('hkb_owner') || '{}'), ...profile };
      localStorage.setItem('hkb_owner', JSON.stringify(owner));
      return owner;
    }
    return requestJson(`${API_BASE}/auth/me`, { method: 'PUT', body: JSON.stringify(profile) });
  },

  async deactivate() {
    if (!localStorage.getItem('hkb_token') || localStorage.getItem('hkb_token') === 'mock-jwt-token') {
      this.logout();
      return;
    }
    const response = await fetch(`${API_BASE}/auth/me`, {
      method: 'DELETE',
      headers: getAuthHeaders(),
    });
    if (!response.ok) throw new Error('Could not deactivate this account.');
    this.logout();
  },
};

const mockLogin = (email) => {
  const owner = { fullName: 'Vivek Kumar', email, phone: '+91 98765 43210' };
  localStorage.setItem('hkb_owner', JSON.stringify(owner));
  return { owner, accessToken: 'mock-jwt-token' };
};

const mockSignup = (profile) => {
  const { password, ...owner } = profile;
  localStorage.setItem('hkb_owner', JSON.stringify(owner));
  return { owner, accessToken: 'mock-jwt-token' };
};

export const hostelService = {
  async getHostels() {
    try {
      const response = await fetch(`${API_BASE}/hostels`, { headers: getAuthHeaders() });
      if (!response.ok) throw new Error('Failed to fetch hostels');
      const [hostels, hostellers] = await Promise.all([
        response.json(),
        fetch(`${API_BASE}/hostellers`, { headers: getAuthHeaders() }).then((result) => {
          if (!result.ok) throw new Error('Failed to fetch hostellers');
          return result.json();
        }),
      ]);

      return await Promise.all(hostels.map(async (hostel) => {
        const [roomsResponse, admissionsResponse] = await Promise.all([
          fetch(`${API_BASE}/hostels/${hostel.hostelId}/rooms`, { headers: getAuthHeaders() }),
          fetch(`${API_BASE}/hostels/${hostel.hostelId}/admissions`, { headers: getAuthHeaders() }),
        ]);
        if (!roomsResponse.ok || !admissionsResponse.ok) throw new Error('Failed to fetch hostel details');
        const [rooms, admissions] = await Promise.all([roomsResponse.json(), admissionsResponse.json()]);
        const activeAdmissions = admissions.filter((admission) =>
          !['COMPLETED', 'CANCELLED'].includes(admission.status));
        const bedsByRoom = await Promise.all(rooms.map(async (room) => {
          const bedsResponse = await fetch(
            `${API_BASE}/hostels/${hostel.hostelId}/rooms/${room.roomId}/beds`,
            { headers: getAuthHeaders() },
          );
          if (!bedsResponse.ok) throw new Error('Failed to fetch room beds');
          const beds = await bedsResponse.json();
          return { room, beds };
        }));

        const floorMap = new Map();
        bedsByRoom.forEach(({ room, beds }, index) => {
          const floorKey = String(room.floorNumber ?? room.floorName ?? 0);
          if (!floorMap.has(floorKey)) {
            const floorName = room.floorName || (Number(room.floorNumber) === 0 ? 'Ground Floor' : `Floor ${room.floorNumber}`);
            floorMap.set(floorKey, {
              id: floorKey,
              name: floorName,
              shortName: floorName.replace(/\s*floor\s*/i, ''),
              rooms: [],
            });
          }
          const floorRooms = floorMap.get(floorKey).rooms;
          const columns = 3;
          floorRooms.push({
            id: String(room.roomId),
            backendId: room.roomId,
            number: room.roomNumber,
            type: String(room.roomType || 'Room').replaceAll('_', ' ').toLowerCase(),
            roomType: room.roomType,
            floorNumber: room.floorNumber,
            floorName: room.floorName,
            monthlyRoomExpense: Number(room.monthlyRoomExpense || 0),
            roomStatus: room.status,
            layoutX: room.layoutX,
            layoutY: room.layoutY,
            layoutWidth: room.layoutWidth,
            layoutHeight: room.layoutHeight,
            x: Number(room.layoutX ?? (7 + (index % columns) * 29)),
            y: Number(room.layoutY ?? (15 + Math.floor(index / columns) * 40)),
            w: Number(room.layoutWidth ?? 24),
            h: Number(room.layoutHeight ?? 30),
            status: String(room.status || 'ACTIVE').toLowerCase(),
            beds: beds.map((bed) => {
              const admission = activeAdmissions.find((item) => item.bedId === bed.bedId);
              const tenant = admission && hostellers.find((item) => item.hostellerId === admission.hostellerId);
              const bedStatus = String(bed.status || '').toUpperCase();
              const status = admission
                ? (Number(admission.outstandingDue) > 0 ? 'overdue' : admission.status === 'VACATING' ? 'vacating' : 'occupied')
                : bedStatus === 'MAINTENANCE' ? 'maintenance' : bedStatus === 'OCCUPIED' ? 'occupied' : 'available';
              return {
                id: bed.bedNumber,
                backendId: bed.bedId,
                status,
                tenant: admission ? {
                  hostellerId: admission.hostellerId,
                  name: admission.hostellerName,
                  phone: tenant?.phone,
                  email: tenant?.email,
                  avatar: tenant?.profileImageUrl,
                  profileImageUrl: tenant?.profileImageUrl,
                  emergencyContactName: tenant?.emergencyContactName,
                  emergencyContactPhone: tenant?.emergencyContactPhone,
                  identityDocumentType: tenant?.identityDocumentType,
                  identityDocumentNumber: tenant?.identityDocumentNumber,
                  hostellerStatus: tenant?.status || 'ACTIVE',
                  joined: admission.joiningDate,
                  vacates: admission.expectedVacatingDate,
                  fee: `₹${Number(admission.monthlyFee || 0).toLocaleString('en-IN')}`,
                  monthlyFee: Number(admission.monthlyFee || 0),
                  paymentStatus: admission.paymentStatus,
                  dues: Number(admission.outstandingDue || 0),
                  nextDue: admission.nextDueDate,
                  admissionId: admission.admissionId,
                } : null,
              };
            }),
          });
        });

        const floors = [...floorMap.values()].sort((first, second) => {
          const firstNumber = Number(first.id);
          const secondNumber = Number(second.id);
          return Number.isNaN(firstNumber) || Number.isNaN(secondNumber)
            ? first.name.localeCompare(second.name)
            : firstNumber - secondNumber;
        });
        return {
          id: hostel.hostelId,
          name: hostel.hostelName,
          location: hostel.location || hostel.city || '',
          addressLine: hostel.addressLine || '',
          city: hostel.city || '',
          imageUrl: hostel.imageUrl || '',
          image: hostel.imageUrl || mockHostels.find((item) => item.name === hostel.hostelName)?.image,
          monthlyFoodExpense: Number(hostel.monthlyFoodExpense || 0),
          status: hostel.status || 'ACTIVE',
          floors,
        };
      }));
    } catch {
      const hostelOverrides = JSON.parse(localStorage.getItem('hkb_mock_hostels') || '{}');
      const roomOverrides = JSON.parse(localStorage.getItem('hkb_mock_rooms') || '{}');
      const hostellerOverrides = JSON.parse(localStorage.getItem('hkb_mock_hostellers') || '{}');
      const paymentOverrides = JSON.parse(localStorage.getItem('hkb_mock_payments') || '{}');
      const completedAdmissions = JSON.parse(localStorage.getItem('hkb_mock_checkouts') || '{}');
      return mockHostels.map((hostel) => ({
        ...hostel,
        ...(hostelOverrides[hostel.id] || {}),
        floors: hostel.floors.map((floor) => ({
          ...floor,
          rooms: floor.rooms.map((room) => ({
            ...room,
            ...(roomOverrides[`${hostel.id}-${room.id}`] || {}),
            backendId: room.id,
            monthlyRoomExpense: Number(roomOverrides[`${hostel.id}-${room.id}`]?.monthlyRoomExpense || 0),
            roomType: room.type.toUpperCase().replaceAll('-', '_').replaceAll(' ', '_'),
            floorNumber: Number(floor.id === 'ground' ? 0 : floor.id === 'first' ? 1 : 2),
            floorName: floor.name,
            roomStatus: 'ACTIVE',
            beds: room.beds.map((bed) => {
              const profile = hostellerOverrides[`demo-${hostel.id}-${room.number}-${bed.id}`] || {};
              const admissionId = `demo-${hostel.id}-${room.number}-${bed.id}`;
              const isCheckedOut = Boolean(completedAdmissions[`${hostel.id}-${admissionId}`]);
              const received = (paymentOverrides[`${hostel.id}-${admissionId}`] || [])
                .reduce((sum, payment) => sum + Number(payment.amount || 0), 0);
              const remainingDue = Math.max(0, Number(bed.tenant?.dues || 0) - received);
              return {
                ...bed,
                status: isCheckedOut ? 'available' : bed.status === 'overdue' ? remainingDue > 0 ? 'overdue' : 'occupied' : bed.status,
                tenant: bed.tenant && !isCheckedOut ? {
                  ...bed.tenant,
                  ...profile,
                  name: profile.fullName || bed.tenant.name,
                  hostellerId: `demo-${hostel.id}-${room.number}-${bed.id}`,
                  admissionId,
                  monthlyFee: Number(String(bed.tenant.fee || '').replace(/[^\d.]/g, '')) || 0,
                  hostellerStatus: profile.status || 'ACTIVE',
                  dues: remainingDue,
                } : null,
              };
            }),
          })),
        })),
      }));
    }
  },

  async getPortfolioExpenses(hostels = []) {
    try {
      const summaries = await Promise.all(hostels.map(async (hostel) => {
        const response = await fetch(`${API_BASE}/hostels/${hostel.id}/financial-summary`, {
          headers: getAuthHeaders(),
        });
        if (!response.ok) throw new Error('Failed to fetch financial summary');
        return response.json();
      }));
      return summaries.reduce((total, summary) => total
        + Number(summary.recordedExpenses || 0)
        + Number(summary.monthlyRecurringExpenses || 0), 0);
    } catch {
      return mockFinancialTotals.foodExpenses;
    }
  },

  async getFinancialOverview(hostelId = null) {
    try {
      if (hostelId) {
        const response = await fetch(`${API_BASE}/hostels/${hostelId}/financial-summary`, { headers: getAuthHeaders() });
        if (!response.ok) throw new Error('Failed to fetch financial summary');
        return await response.json();
      }
      return { overview: mockFinancialOverview, totals: mockFinancialTotals };
    } catch {
      if (hostelId) {
        const item = mockFinancialOverview.find((h) => h.hostelId === hostelId) || mockFinancialOverview[0];
        return item;
      }
      return { overview: mockFinancialOverview, totals: mockFinancialTotals };
    }
  },

  async getTenants(hostels = []) {
    try {
      const profiles = await requestJson(`${API_BASE}/hostellers`);
      const assignments = new Map();
      hostels.forEach((hostel) => hostel.floors.forEach((floor) => floor.rooms.forEach((room) => {
        room.beds.forEach((bed) => {
          if (bed.tenant?.hostellerId) {
            assignments.set(bed.tenant.hostellerId, {
              hostelName: hostel.name,
              hostelId: hostel.id,
              floorName: floor.name,
              roomNumber: room.number,
              bedNumber: bed.id,
              admissionId: bed.tenant.admissionId,
              bedStatus: bed.status,
              monthlyFee: bed.tenant.monthlyFee || bed.tenant.fee,
              dues: bed.tenant.dues,
              nextDue: bed.tenant.nextDue,
            });
          }
        });
      })));
      return profiles.map((profile) => ({
        ...profile,
        ...assignments.get(profile.hostellerId),
      }));
    } catch {
      const profiles = new Map();
      hostels.forEach((hostel) => hostel.floors.forEach((floor) => floor.rooms.forEach((room) => {
        room.beds.forEach((bed) => {
          if (!bed.tenant) return;
          const tenant = bed.tenant;
          profiles.set(tenant.hostellerId || `${hostel.id}-${tenant.name}`, {
            hostellerId: tenant.hostellerId,
            fullName: tenant.name,
            phone: tenant.phone,
            email: tenant.email || '',
            profileImageUrl: tenant.profileImageUrl,
            emergencyContactName: tenant.emergencyContactName || '',
            emergencyContactPhone: tenant.emergencyContactPhone || '',
            identityDocumentType: tenant.identityDocumentType || '',
            identityDocumentNumber: tenant.identityDocumentNumber || '',
            status: tenant.hostellerStatus || 'ACTIVE',
            hostelName: hostel.name,
            hostelId: hostel.id,
            floorName: floor.name,
            roomNumber: room.number,
            bedNumber: bed.id,
            admissionId: tenant.admissionId,
            bedStatus: bed.status,
            monthlyFee: tenant.monthlyFee || tenant.fee,
            dues: tenant.dues,
            nextDue: tenant.nextDue,
          });
        });
      })));
      const overrides = JSON.parse(localStorage.getItem('hkb_mock_hostellers') || '{}');
      return [...profiles.values()].map((profile) => ({
        ...profile,
        ...(overrides[profile.hostellerId] || {}),
      }));
    }
  },

  async updateHosteller(hostellerId, profile) {
    if (!localStorage.getItem('hkb_token') || localStorage.getItem('hkb_token') === 'mock-jwt-token') {
      const profiles = JSON.parse(localStorage.getItem('hkb_mock_hostellers') || '{}');
      profiles[hostellerId] = profile;
      localStorage.setItem('hkb_mock_hostellers', JSON.stringify(profiles));
      return { hostellerId, ...profile };
    }
    return requestJson(`${API_BASE}/hostellers/${hostellerId}`, {
      method: 'PUT',
      body: JSON.stringify(profile),
    });
  },

  async updateHostel(hostelId, hostel) {
    if (!localStorage.getItem('hkb_token') || localStorage.getItem('hkb_token') === 'mock-jwt-token') {
      const hostels = JSON.parse(localStorage.getItem('hkb_mock_hostels') || '{}');
      hostels[hostelId] = { name: hostel.hostelName, location: hostel.location, monthlyFoodExpense: Number(hostel.monthlyFoodExpense), status: hostel.status };
      localStorage.setItem('hkb_mock_hostels', JSON.stringify(hostels));
      return { hostelId, ...hostel };
    }
    return requestJson(`${API_BASE}/hostels/${hostelId}`, {
      method: 'PUT',
      body: JSON.stringify(hostel),
    });
  },

  async updateRoom(hostelId, roomId, room) {
    if (!localStorage.getItem('hkb_token') || localStorage.getItem('hkb_token') === 'mock-jwt-token') {
      const rooms = JSON.parse(localStorage.getItem('hkb_mock_rooms') || '{}');
      rooms[`${hostelId}-${roomId}`] = { monthlyRoomExpense: Number(room.monthlyRoomExpense) };
      localStorage.setItem('hkb_mock_rooms', JSON.stringify(rooms));
      return { roomId, ...room };
    }
    return requestJson(`${API_BASE}/hostels/${hostelId}/rooms/${roomId}`, {
      method: 'PUT',
      body: JSON.stringify(room),
    });
  },

  async getPaymentLedger(hostels = []) {
    const admissions = hostels.flatMap((hostel) => hostel.floors.flatMap((floor) => floor.rooms.flatMap((room) =>
      room.beds.filter((bed) => bed.tenant?.admissionId).map((bed) => ({
        hostel,
        floor,
        room,
        bed,
        tenant: bed.tenant,
      })),
    )));
    const token = localStorage.getItem('hkb_token');
    if (!token || token === 'mock-jwt-token') {
      const savedReceipts = JSON.parse(localStorage.getItem('hkb_mock_payments') || '{}');
      return admissions.map((item) => {
        const key = `${item.hostel.id}-${item.tenant.admissionId}`;
        return { ...item, key, cycles: [], payments: savedReceipts[key] || [] };
      });
    }

    try {
      return await Promise.all(admissions.map(async (item) => {
        const cycleList = await requestJson(
          `${API_BASE}/hostels/${item.hostel.id}/admissions/${item.tenant.admissionId}/billing-cycles`,
        );
        const cycleDetails = await Promise.all(cycleList.map(async (cycle) => ({
          ...cycle,
          payments: await requestJson(
            `${API_BASE}/hostels/${item.hostel.id}/admissions/${item.tenant.admissionId}/billing-cycles/${cycle.billingCycleId}/payments`,
          ),
        })));
        return { ...item, key: `${item.hostel.id}-${item.tenant.admissionId}`, cycles: cycleDetails, payments: cycleDetails.flatMap((cycle) => cycle.payments) };
      }));
    } catch {
      return admissions.map((item) => ({ ...item, key: `${item.hostel.id}-${item.tenant.admissionId}`, cycles: [], payments: [] }));
    }
  },

  async issueBillingCycle(hostelId, admissionId, cycle) {
    return requestJson(`${API_BASE}/hostels/${hostelId}/admissions/${admissionId}/billing-cycles`, {
      method: 'POST',
      body: JSON.stringify(cycle),
    });
  },

  async recordPayment(hostelId, admissionId, cycleId, payment) {
    return requestJson(`${API_BASE}/hostels/${hostelId}/admissions/${admissionId}/billing-cycles/${cycleId}/payments`, {
      method: 'POST',
      body: JSON.stringify(payment),
    });
  },

  async checkoutTenant(hostelId, admissionId, hostellerId) {
    if (!localStorage.getItem('hkb_token') || localStorage.getItem('hkb_token') === 'mock-jwt-token') {
      const checkouts = JSON.parse(localStorage.getItem('hkb_mock_checkouts') || '{}');
      checkouts[`${hostelId}-${admissionId}`] = true;
      localStorage.setItem('hkb_mock_checkouts', JSON.stringify(checkouts));
      const profiles = JSON.parse(localStorage.getItem('hkb_mock_hostellers') || '{}');
      profiles[hostellerId] = { ...profiles[hostellerId], status: 'INACTIVE' };
      localStorage.setItem('hkb_mock_hostellers', JSON.stringify(profiles));
      return;
    }
    return requestJson(`${API_BASE}/hostels/${hostelId}/admissions/${admissionId}/checkout`, { method: 'POST' });
  },
};

async function requestJson(url, options = {}) {
  const response = await fetch(url, {
    ...options,
    headers: { ...getAuthHeaders(), ...options.headers },
  });
  if (!response.ok) {
    let message = 'Request failed. Please try again.';
    try {
      const error = await response.json();
      message = error.message || error.detail || message;
    } catch { /* Response body is optional. */ }
    throw new Error(message);
  }
  if (response.status === 204) return null;
  return response.json();
}
