// ========================================================
// Transport Management System (TMS) - Frontend Engine
// Vanilla JavaScript + Fetch API
// ========================================================

document.addEventListener('DOMContentLoaded', () => {
    setupNavigation();
    loadDashboard();
});

// Toast notification helper
function showToast(message, isError = false) {
    const toast = document.getElementById('toast');
    toast.textContent = message;
    toast.style.backgroundColor = isError ? '#FF3B30' : '#34C759'; // Apple Red or Apple Green
    toast.classList.add('show');
    setTimeout(() => {
        toast.classList.remove('show');
    }, 3500);
}

// --------------------------------------------------------
// Navigation & Tab Switching
// --------------------------------------------------------
function setupNavigation() {
    const navItems = document.querySelectorAll('.nav-item');
    navItems.forEach(item => {
        item.addEventListener('click', (e) => {
            e.preventDefault();
            const target = item.getAttribute('data-target');

            navItems.forEach(nav => nav.classList.remove('active'));
            document.querySelectorAll('.content-section').forEach(sec => sec.classList.remove('active'));

            item.classList.add('active');
            const targetSection = document.getElementById(target);
            if (targetSection) targetSection.classList.add('active');

            // Trigger data load per module
            switch (target) {
                case 'overview': loadDashboard(); break;
                case 'vehicles': loadVehicles(); break;
                case 'drivers': loadDrivers(); break;
                case 'routes': loadRoutes(); break;
                case 'trips': loadTrips(); break;
                case 'passengers': loadPassengers(); break;
                case 'bookings': loadBookings(); break;
                case 'payments': loadPayments(); break;
            }
        });
    });
}

// --------------------------------------------------------
// 1. Dashboard
// --------------------------------------------------------
async function loadDashboard() {
    try {
        const res = await fetch('/api/dashboard');
        const data = await res.json();

        if (res.ok) {
            document.getElementById('stat-vehicles').textContent = data.total_vehicles;
            document.getElementById('stat-drivers').textContent = data.total_drivers;
            document.getElementById('stat-trips').textContent = data.total_trips;
            document.getElementById('stat-bookings').textContent = data.total_bookings;
            document.getElementById('stat-revenue').textContent = `₹${parseFloat(data.total_revenue).toFixed(2)}`;

            // Recent Bookings
            const bookingsTbody = document.getElementById('recent-bookings-tbody');
            if (data.recent_bookings.length === 0) {
                bookingsTbody.innerHTML = '<tr><td colspan="5" class="text-center">No recent bookings</td></tr>';
            } else {
                bookingsTbody.innerHTML = data.recent_bookings.map(b => `
                    <tr>
                        <td>#${b.booking_id}</td>
                        <td>${b.passenger_name}</td>
                        <td>${b.source} &rarr; ${b.destination}</td>
                        <td>Seat ${b.seat_number}</td>
                        <td><span class="badge ${b.booking_status.toLowerCase()}">${b.booking_status}</span></td>
                    </tr>
                `).join('');
            }

            // Recent Trips
            const tripsTbody = document.getElementById('recent-trips-tbody');
            if (data.recent_trips.length === 0) {
                tripsTbody.innerHTML = '<tr><td colspan="5" class="text-center">No recent trips</td></tr>';
            } else {
                tripsTbody.innerHTML = data.recent_trips.map(t => `
                    <tr>
                        <td>#${t.trip_id}</td>
                        <td>${t.vehicle_number}</td>
                        <td>${t.driver_name}</td>
                        <td>${t.source} &rarr; ${t.destination}</td>
                        <td><span class="badge ${t.trip_status.toLowerCase().replace(' ', '-')}">${t.trip_status}</span></td>
                    </tr>
                `).join('');
            }
        }
    } catch (err) {
        showToast('Failed to load dashboard data', true);
    }
}

// --------------------------------------------------------
// 2. Vehicles Module
// --------------------------------------------------------
let cachedVehicles = [];

async function loadVehicles() {
    try {
        const res = await fetch('/api/vehicles');
        cachedVehicles = await res.json();
        renderVehicles(cachedVehicles);
    } catch (err) {
        showToast('Error loading vehicles', true);
    }
}

function renderVehicles(vehicles) {
    const tbody = document.getElementById('vehicles-tbody');
    if (!vehicles.length) {
        tbody.innerHTML = '<tr><td colspan="6" class="text-center">No vehicles found</td></tr>';
        return;
    }
    tbody.innerHTML = vehicles.map(v => `
        <tr>
            <td>#${v.vehicle_id}</td>
            <td><strong>${v.vehicle_number}</strong></td>
            <td>${v.vehicle_type}</td>
            <td>${v.capacity} Passengers</td>
            <td><span class="badge ${v.status.toLowerCase().replace(' ', '-')}">${v.status}</span></td>
            <td>
                <button class="btn btn-secondary btn-sm" onclick='editVehicle(${JSON.stringify(v)})'>Edit</button>
                <button class="btn btn-secondary btn-sm" onclick='deleteVehicle(${v.vehicle_id})'>Delete</button>
            </td>
        </tr>
    `).join('');
}

async function saveVehicle(e) {
    e.preventDefault();
    const id = document.getElementById('vehicle_id').value;
    const payload = {
        vehicle_number: document.getElementById('vehicle_number').value.trim(),
        vehicle_type: document.getElementById('vehicle_type').value,
        capacity: parseInt(document.getElementById('capacity').value),
        status: document.getElementById('vehicle_status').value
    };

    const method = id ? 'PUT' : 'POST';
    const url = id ? `/api/vehicles/${id}` : '/api/vehicles';

    try {
        const res = await fetch(url, {
            method: method,
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });
        const result = await res.json();
        if (res.ok) {
            showToast(result.message);
            closeModal('vehicleModal');
            loadVehicles();
        } else {
            showToast(result.error || 'Operation failed', true);
        }
    } catch (err) {
        showToast('Network error', true);
    }
}

function editVehicle(v) {
    document.getElementById('vehicleModalTitle').textContent = 'Edit Vehicle';
    document.getElementById('vehicle_id').value = v.vehicle_id;
    document.getElementById('vehicle_number').value = v.vehicle_number;
    document.getElementById('vehicle_type').value = v.vehicle_type;
    document.getElementById('capacity').value = v.capacity;
    document.getElementById('vehicle_status').value = v.status;
    openModal('vehicleModal');
}

async function deleteVehicle(id) {
    if (!confirm('Are you sure you want to delete this vehicle?')) return;
    try {
        const res = await fetch(`/api/vehicles/${id}`, { method: 'DELETE' });
        const result = await res.json();
        if (res.ok) {
            showToast(result.message);
            loadVehicles();
        } else {
            showToast(result.error, true);
        }
    } catch (err) {
        showToast('Network error', true);
    }
}

// --------------------------------------------------------
// 3. Drivers Module
// --------------------------------------------------------
let cachedDrivers = [];

async function loadDrivers() {
    try {
        const res = await fetch('/api/drivers');
        cachedDrivers = await res.json();
        renderDrivers(cachedDrivers);
    } catch (err) {
        showToast('Error loading drivers', true);
    }
}

function renderDrivers(drivers) {
    const tbody = document.getElementById('drivers-tbody');
    if (!drivers.length) {
        tbody.innerHTML = '<tr><td colspan="7" class="text-center">No drivers found</td></tr>';
        return;
    }
    tbody.innerHTML = drivers.map(d => `
        <tr>
            <td>#${d.driver_id}</td>
            <td><strong>${d.driver_name}</strong></td>
            <td>${d.phone}</td>
            <td>${d.license_number}</td>
            <td>${d.experience} yrs</td>
            <td><span class="badge ${d.status.toLowerCase().replace(' ', '-')}">${d.status}</span></td>
            <td>
                <button class="btn btn-secondary btn-sm" onclick='editDriver(${JSON.stringify(d)})'>Edit</button>
                <button class="btn btn-secondary btn-sm" onclick='deleteDriver(${d.driver_id})'>Delete</button>
            </td>
        </tr>
    `).join('');
}

async function saveDriver(e) {
    e.preventDefault();
    const id = document.getElementById('driver_id').value;
    const payload = {
        driver_name: document.getElementById('driver_name').value.trim(),
        phone: document.getElementById('driver_phone').value.trim(),
        license_number: document.getElementById('license_number').value.trim(),
        experience: parseInt(document.getElementById('experience').value),
        status: document.getElementById('driver_status').value
    };

    const method = id ? 'PUT' : 'POST';
    const url = id ? `/api/drivers/${id}` : '/api/drivers';

    try {
        const res = await fetch(url, {
            method: method,
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });
        const result = await res.json();
        if (res.ok) {
            showToast(result.message);
            closeModal('driverModal');
            loadDrivers();
        } else {
            showToast(result.error || 'Operation failed', true);
        }
    } catch (err) {
        showToast('Network error', true);
    }
}

function editDriver(d) {
    document.getElementById('driverModalTitle').textContent = 'Edit Driver';
    document.getElementById('driver_id').value = d.driver_id;
    document.getElementById('driver_name').value = d.driver_name;
    document.getElementById('driver_phone').value = d.phone;
    document.getElementById('license_number').value = d.license_number;
    document.getElementById('experience').value = d.experience;
    document.getElementById('driver_status').value = d.status;
    openModal('driverModal');
}

async function deleteDriver(id) {
    if (!confirm('Are you sure you want to delete this driver?')) return;
    try {
        const res = await fetch(`/api/drivers/${id}`, { method: 'DELETE' });
        const result = await res.json();
        if (res.ok) {
            showToast(result.message);
            loadDrivers();
        } else {
            showToast(result.error, true);
        }
    } catch (err) {
        showToast('Network error', true);
    }
}

// --------------------------------------------------------
// 4. Routes Module
// --------------------------------------------------------
let cachedRoutes = [];

async function loadRoutes() {
    try {
        const res = await fetch('/api/routes');
        cachedRoutes = await res.json();
        renderRoutes(cachedRoutes);
    } catch (err) {
        showToast('Error loading routes', true);
    }
}

function renderRoutes(routes) {
    const tbody = document.getElementById('routes-tbody');
    if (!routes.length) {
        tbody.innerHTML = '<tr><td colspan="6" class="text-center">No routes found</td></tr>';
        return;
    }
    tbody.innerHTML = routes.map(r => `
        <tr>
            <td>#${r.route_id}</td>
            <td><strong>${r.source}</strong></td>
            <td><strong>${r.destination}</strong></td>
            <td>${r.distance} km</td>
            <td>${r.estimated_duration}</td>
            <td>
                <button class="btn btn-secondary btn-sm" onclick='editRoute(${JSON.stringify(r)})'>Edit</button>
                <button class="btn btn-secondary btn-sm" onclick='deleteRoute(${r.route_id})'>Delete</button>
            </td>
        </tr>
    `).join('');
}

async function saveRoute(e) {
    e.preventDefault();
    const id = document.getElementById('route_id').value;
    const payload = {
        source: document.getElementById('source').value.trim(),
        destination: document.getElementById('destination').value.trim(),
        distance: parseFloat(document.getElementById('distance').value),
        estimated_duration: document.getElementById('estimated_duration').value.trim()
    };

    const method = id ? 'PUT' : 'POST';
    const url = id ? `/api/routes/${id}` : '/api/routes';

    try {
        const res = await fetch(url, {
            method: method,
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });
        const result = await res.json();
        if (res.ok) {
            showToast(result.message);
            closeModal('routeModal');
            loadRoutes();
        } else {
            showToast(result.error || 'Operation failed', true);
        }
    } catch (err) {
        showToast('Network error', true);
    }
}

function editRoute(r) {
    document.getElementById('routeModalTitle').textContent = 'Edit Route';
    document.getElementById('route_id').value = r.route_id;
    document.getElementById('source').value = r.source;
    document.getElementById('destination').value = r.destination;
    document.getElementById('distance').value = r.distance;
    document.getElementById('estimated_duration').value = r.estimated_duration;
    openModal('routeModal');
}

async function deleteRoute(id) {
    if (!confirm('Are you sure you want to delete this route?')) return;
    try {
        const res = await fetch(`/api/routes/${id}`, { method: 'DELETE' });
        const result = await res.json();
        if (res.ok) {
            showToast(result.message);
            loadRoutes();
        } else {
            showToast(result.error, true);
        }
    } catch (err) {
        showToast('Network error', true);
    }
}

// --------------------------------------------------------
// 5. Trips Module
// --------------------------------------------------------
async function loadTrips() {
    try {
        const res = await fetch('/api/trips');
        const trips = await res.json();
        const tbody = document.getElementById('trips-tbody');
        if (!trips.length) {
            tbody.innerHTML = '<tr><td colspan="8" class="text-center">No trips found</td></tr>';
            return;
        }
        tbody.innerHTML = trips.map(t => `
            <tr>
                <td>#${t.trip_id}</td>
                <td>${t.vehicle_number}</td>
                <td>${t.driver_name}</td>
                <td>${t.source} &rarr; ${t.destination}</td>
                <td>${formatDateTime(t.departure_time)}</td>
                <td>${formatDateTime(t.arrival_time)}</td>
                <td><span class="badge ${t.trip_status.toLowerCase().replace(' ', '-')}">${t.trip_status}</span></td>
                <td>
                    <button class="btn btn-secondary btn-sm" onclick='editTrip(${JSON.stringify(t)})'>Edit</button>
                    <button class="btn btn-secondary btn-sm" onclick='deleteTrip(${t.trip_id})'>Delete</button>
                </td>
            </tr>
        `).join('');
    } catch (err) {
        showToast('Error loading trips', true);
    }
}

async function populateTripDropdowns() {
    const [vehiclesRes, driversRes, routesRes] = await Promise.all([
        fetch('/api/vehicles'),
        fetch('/api/drivers'),
        fetch('/api/routes')
    ]);
    const vehicles = await vehiclesRes.json();
    const drivers = await driversRes.json();
    const routes = await routesRes.json();

    document.getElementById('trip_vehicle_id').innerHTML = vehicles.map(v => `<option value="${v.vehicle_id}">${v.vehicle_number} (${v.vehicle_type})</option>`).join('');
    document.getElementById('trip_driver_id').innerHTML = drivers.map(d => `<option value="${d.driver_id}">${d.driver_name} - ${d.status}</option>`).join('');
    document.getElementById('trip_route_id').innerHTML = routes.map(r => `<option value="${r.route_id}">${r.source} &rarr; ${r.destination} (${r.distance}km)</option>`).join('');
}

async function saveTrip(e) {
    e.preventDefault();
    const id = document.getElementById('trip_id').value;
    const payload = {
        vehicle_id: parseInt(document.getElementById('trip_vehicle_id').value),
        driver_id: parseInt(document.getElementById('trip_driver_id').value),
        route_id: parseInt(document.getElementById('trip_route_id').value),
        departure_time: document.getElementById('departure_time').value.replace('T', ' ') + ':00',
        arrival_time: document.getElementById('arrival_time').value.replace('T', ' ') + ':00',
        trip_status: document.getElementById('trip_status').value
    };

    const method = id ? 'PUT' : 'POST';
    const url = id ? `/api/trips/${id}` : '/api/trips';

    try {
        const res = await fetch(url, {
            method: method,
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });
        const result = await res.json();
        if (res.ok) {
            showToast(result.message);
            closeModal('tripModal');
            loadTrips();
        } else {
            showToast(result.error || 'Operation failed', true);
        }
    } catch (err) {
        showToast('Network error', true);
    }
}

async function editTrip(t) {
    await populateTripDropdowns();
    document.getElementById('tripModalTitle').textContent = 'Edit Trip';
    document.getElementById('trip_id').value = t.trip_id;
    document.getElementById('trip_vehicle_id').value = t.vehicle_id;
    document.getElementById('trip_driver_id').value = t.driver_id;
    document.getElementById('trip_route_id').value = t.route_id;
    document.getElementById('departure_time').value = toLocalISOString(t.departure_time);
    document.getElementById('arrival_time').value = toLocalISOString(t.arrival_time);
    document.getElementById('trip_status').value = t.trip_status;
    openModal('tripModal');
}

async function deleteTrip(id) {
    if (!confirm('Are you sure you want to delete this trip?')) return;
    try {
        const res = await fetch(`/api/trips/${id}`, { method: 'DELETE' });
        const result = await res.json();
        if (res.ok) {
            showToast(result.message);
            loadTrips();
        } else {
            showToast(result.error, true);
        }
    } catch (err) {
        showToast('Network error', true);
    }
}

// --------------------------------------------------------
// 6. Passengers Module
// --------------------------------------------------------
let cachedPassengers = [];

async function loadPassengers() {
    try {
        const res = await fetch('/api/passengers');
        cachedPassengers = await res.json();
        renderPassengers(cachedPassengers);
    } catch (err) {
        showToast('Error loading passengers', true);
    }
}

function renderPassengers(passengers) {
    const tbody = document.getElementById('passengers-tbody');
    if (!passengers.length) {
        tbody.innerHTML = '<tr><td colspan="5" class="text-center">No passengers registered</td></tr>';
        return;
    }
    tbody.innerHTML = passengers.map(p => `
        <tr>
            <td>#${p.passenger_id}</td>
            <td><strong>${p.passenger_name}</strong></td>
            <td>${p.phone}</td>
            <td>${p.email}</td>
            <td>
                <button class="btn btn-secondary btn-sm" onclick='editPassenger(${JSON.stringify(p)})'>Edit</button>
                <button class="btn btn-secondary btn-sm" onclick='deletePassenger(${p.passenger_id})'>Delete</button>
            </td>
        </tr>
    `).join('');
}

async function savePassenger(e) {
    e.preventDefault();
    const id = document.getElementById('passenger_id').value;
    const payload = {
        passenger_name: document.getElementById('passenger_name').value.trim(),
        phone: document.getElementById('passenger_phone').value.trim(),
        email: document.getElementById('passenger_email').value.trim()
    };

    const method = id ? 'PUT' : 'POST';
    const url = id ? `/api/passengers/${id}` : '/api/passengers';

    try {
        const res = await fetch(url, {
            method: method,
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });
        const result = await res.json();
        if (res.ok) {
            showToast(result.message);
            closeModal('passengerModal');
            loadPassengers();
        } else {
            showToast(result.error || 'Operation failed', true);
        }
    } catch (err) {
        showToast('Network error', true);
    }
}

function editPassenger(p) {
    document.getElementById('passengerModalTitle').textContent = 'Edit Passenger';
    document.getElementById('passenger_id').value = p.passenger_id;
    document.getElementById('passenger_name').value = p.passenger_name;
    document.getElementById('passenger_phone').value = p.phone;
    document.getElementById('passenger_email').value = p.email;
    openModal('passengerModal');
}

async function deletePassenger(id) {
    if (!confirm('Are you sure you want to delete this passenger?')) return;
    try {
        const res = await fetch(`/api/passengers/${id}`, { method: 'DELETE' });
        const result = await res.json();
        if (res.ok) {
            showToast(result.message);
            loadPassengers();
        } else {
            showToast(result.error, true);
        }
    } catch (err) {
        showToast('Network error', true);
    }
}

// --------------------------------------------------------
// 7. Bookings Module
// --------------------------------------------------------
async function loadBookings() {
    try {
        const res = await fetch('/api/bookings');
        const bookings = await res.json();
        const tbody = document.getElementById('bookings-tbody');
        if (!bookings.length) {
            tbody.innerHTML = '<tr><td colspan="8" class="text-center">No bookings found</td></tr>';
            return;
        }
        tbody.innerHTML = bookings.map(b => `
            <tr>
                <td>#${b.booking_id}</td>
                <td><strong>${b.passenger_name}</strong></td>
                <td>Trip #${b.trip_id}</td>
                <td>${b.source} &rarr; ${b.destination}</td>
                <td>Seat ${b.seat_number}</td>
                <td>${formatDateTime(b.booking_date)}</td>
                <td><span class="badge ${b.booking_status.toLowerCase()}">${b.booking_status}</span></td>
                <td>
                    <button class="btn btn-secondary btn-sm" onclick='editBooking(${JSON.stringify(b)})'>Edit</button>
                    <button class="btn btn-secondary btn-sm" onclick='deleteBooking(${b.booking_id})'>Cancel</button>
                </td>
            </tr>
        `).join('');
    } catch (err) {
        showToast('Error loading bookings', true);
    }
}

async function populateBookingDropdowns() {
    const [passengersRes, tripsRes] = await Promise.all([
        fetch('/api/passengers'),
        fetch('/api/trips')
    ]);
    const passengers = await passengersRes.json();
    const trips = await tripsRes.json();

    document.getElementById('booking_passenger_id').innerHTML = passengers.map(p => `<option value="${p.passenger_id}">${p.passenger_name} (${p.phone})</option>`).join('');
    document.getElementById('booking_trip_id').innerHTML = trips.map(t => `<option value="${t.trip_id}">Trip #${t.trip_id} (${t.source} &rarr; ${t.destination})</option>`).join('');
}

async function saveBooking(e) {
    e.preventDefault();
    const id = document.getElementById('booking_id').value;
    const payload = {
        passenger_id: parseInt(document.getElementById('booking_passenger_id').value),
        trip_id: parseInt(document.getElementById('booking_trip_id').value),
        seat_number: parseInt(document.getElementById('seat_number').value),
        booking_status: document.getElementById('booking_status').value
    };

    const method = id ? 'PUT' : 'POST';
    const url = id ? `/api/bookings/${id}` : '/api/bookings';

    try {
        const res = await fetch(url, {
            method: method,
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });
        const result = await res.json();
        if (res.ok) {
            showToast(result.message);
            closeModal('bookingModal');
            loadBookings();
        } else {
            showToast(result.error || 'Operation failed', true);
        }
    } catch (err) {
        showToast('Network error', true);
    }
}

async function editBooking(b) {
    await populateBookingDropdowns();
    document.getElementById('bookingModalTitle').textContent = 'Edit Booking';
    document.getElementById('booking_id').value = b.booking_id;
    document.getElementById('booking_passenger_id').value = b.passenger_id;
    document.getElementById('booking_trip_id').value = b.trip_id;
    document.getElementById('seat_number').value = b.seat_number;
    document.getElementById('booking_status').value = b.booking_status;
    openModal('bookingModal');
}

async function deleteBooking(id) {
    if (!confirm('Are you sure you want to cancel this booking?')) return;
    try {
        const res = await fetch(`/api/bookings/${id}`, { method: 'DELETE' });
        const result = await res.json();
        if (res.ok) {
            showToast(result.message);
            loadBookings();
        } else {
            showToast(result.error, true);
        }
    } catch (err) {
        showToast('Network error', true);
    }
}

// --------------------------------------------------------
// 8. Payments Module
// --------------------------------------------------------
async function loadPayments() {
    try {
        const res = await fetch('/api/payments');
        const payments = await res.json();
        const tbody = document.getElementById('payments-tbody');
        if (!payments.length) {
            tbody.innerHTML = '<tr><td colspan="8" class="text-center">No payment records found</td></tr>';
            return;
        }
        tbody.innerHTML = payments.map(p => `
            <tr>
                <td>#${p.payment_id}</td>
                <td>Booking #${p.booking_id}</td>
                <td>${p.passenger_name}</td>
                <td><strong>₹${parseFloat(p.amount).toFixed(2)}</strong></td>
                <td>${p.payment_method}</td>
                <td>${formatDateTime(p.payment_date)}</td>
                <td><span class="badge ${p.payment_status.toLowerCase()}">${p.payment_status}</span></td>
                <td>
                    <button class="btn btn-secondary btn-sm" onclick='editPayment(${JSON.stringify(p)})'>Edit</button>
                    <button class="btn btn-secondary btn-sm" onclick='deletePayment(${p.payment_id})'>Delete</button>
                </td>
            </tr>
        `).join('');
    } catch (err) {
        showToast('Error loading payments', true);
    }
}

async function populatePaymentDropdowns() {
    const res = await fetch('/api/bookings');
    const bookings = await res.json();
    document.getElementById('payment_booking_id').innerHTML = bookings.map(b => `<option value="${b.booking_id}">Booking #${b.booking_id} - ${b.passenger_name} (Trip #${b.trip_id})</option>`).join('');
}

async function savePayment(e) {
    e.preventDefault();
    const id = document.getElementById('payment_id').value;
    const payload = {
        booking_id: parseInt(document.getElementById('payment_booking_id').value),
        amount: parseFloat(document.getElementById('payment_amount').value),
        payment_method: document.getElementById('payment_method').value,
        payment_status: document.getElementById('payment_status').value
    };

    const method = id ? 'PUT' : 'POST';
    const url = id ? `/api/payments/${id}` : '/api/payments';

    try {
        const res = await fetch(url, {
            method: method,
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });
        const result = await res.json();
        if (res.ok) {
            showToast(result.message);
            closeModal('paymentModal');
            loadPayments();
        } else {
            showToast(result.error || 'Operation failed', true);
        }
    } catch (err) {
        showToast('Network error', true);
    }
}

async function editPayment(p) {
    await populatePaymentDropdowns();
    document.getElementById('paymentModalTitle').textContent = 'Edit Payment';
    document.getElementById('payment_id').value = p.payment_id;
    document.getElementById('payment_booking_id').value = p.booking_id;
    document.getElementById('payment_amount').value = p.amount;
    document.getElementById('payment_method').value = p.payment_method;
    document.getElementById('payment_status').value = p.payment_status;
    openModal('paymentModal');
}

async function deletePayment(id) {
    if (!confirm('Are you sure you want to delete this payment record?')) return;
    try {
        const res = await fetch(`/api/payments/${id}`, { method: 'DELETE' });
        const result = await res.json();
        if (res.ok) {
            showToast(result.message);
            loadPayments();
        } else {
            showToast(result.error, true);
        }
    } catch (err) {
        showToast('Network error', true);
    }
}

// --------------------------------------------------------
// Modal Helpers & Form Reset
// --------------------------------------------------------
async function openModal(modalId, mode = 'open') {
    const modal = document.getElementById(modalId);
    if (mode === 'add') {
        const form = modal.querySelector('form');
        if (form) form.reset();
        const hiddenId = form.querySelector('input[type="hidden"]');
        if (hiddenId) hiddenId.value = '';

        const title = modal.querySelector('h2');
        if (modalId === 'vehicleModal') title.textContent = 'Add Vehicle';
        if (modalId === 'driverModal') title.textContent = 'Add Driver';
        if (modalId === 'routeModal') title.textContent = 'Add Route';
        if (modalId === 'tripModal') {
            title.textContent = 'Create Trip';
            await populateTripDropdowns();
        }
        if (modalId === 'passengerModal') title.textContent = 'Register Passenger';
        if (modalId === 'bookingModal') {
            title.textContent = 'Create Booking';
            await populateBookingDropdowns();
        }
        if (modalId === 'paymentModal') {
            title.textContent = 'Record Payment';
            await populatePaymentDropdowns();
        }
    }
    modal.classList.add('active');
}

function closeModal(modalId) {
    document.getElementById(modalId).classList.remove('active');
}

// Close modal if user clicks outside modal-content
window.onclick = function(event) {
    if (event.target.classList.contains('modal')) {
        event.target.classList.remove('active');
    }
};

// --------------------------------------------------------
// Search & Filter
// --------------------------------------------------------
function filterTable(module) {
    const term = document.getElementById(`search-${module}`).value.toLowerCase();
    if (module === 'vehicles') {
        const filtered = cachedVehicles.filter(v =>
            v.vehicle_number.toLowerCase().includes(term) ||
            v.vehicle_type.toLowerCase().includes(term) ||
            v.status.toLowerCase().includes(term)
        );
        renderVehicles(filtered);
    } else if (module === 'drivers') {
        const filtered = cachedDrivers.filter(d =>
            d.driver_name.toLowerCase().includes(term) ||
            d.phone.toLowerCase().includes(term) ||
            d.license_number.toLowerCase().includes(term)
        );
        renderDrivers(filtered);
    } else if (module === 'routes') {
        const filtered = cachedRoutes.filter(r =>
            r.source.toLowerCase().includes(term) ||
            r.destination.toLowerCase().includes(term)
        );
        renderRoutes(filtered);
    } else if (module === 'passengers') {
        const filtered = cachedPassengers.filter(p =>
            p.passenger_name.toLowerCase().includes(term) ||
            p.phone.toLowerCase().includes(term) ||
            p.email.toLowerCase().includes(term)
        );
        renderPassengers(filtered);
    }
}

// --------------------------------------------------------
// Utilities (Dates, Formatting)
// --------------------------------------------------------
function formatDateTime(str) {
    if (!str) return 'N/A';
    const date = new Date(str);
    return isNaN(date) ? str : date.toLocaleString('en-US', {
        month: 'short', day: 'numeric', year: 'numeric',
        hour: '2-digit', minute: '2-digit'
    });
}

function toLocalISOString(dateStr) {
    if (!dateStr) return '';
    const d = new Date(dateStr);
    const pad = n => n < 10 ? '0' + n : n;
    return `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}
