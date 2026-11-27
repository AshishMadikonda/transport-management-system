from flask import Flask, render_template, request, jsonify
from db import get_db_connection
from mysql.connector import Error

app = Flask(__name__)

# --- WEB PAGE ROUTE ---
@app.route('/')
def index():
    return render_template('index.html')


# ========================================================
# A. DASHBOARD API
# ========================================================
@app.route('/api/dashboard', methods=['GET'])
def get_dashboard_stats():
    conn = get_db_connection()
    if not conn:
        return jsonify({"error": "Database connection failed"}), 500
    
    cursor = conn.cursor(dictionary=True)
    try:
        cursor.execute("SELECT COUNT(*) AS total_vehicles FROM vehicles")
        total_vehicles = cursor.fetchone()['total_vehicles']

        cursor.execute("SELECT COUNT(*) AS total_drivers FROM drivers")
        total_drivers = cursor.fetchone()['total_drivers']

        cursor.execute("SELECT COUNT(*) AS total_trips FROM trips")
        total_trips = cursor.fetchone()['total_trips']

        cursor.execute("SELECT COUNT(*) AS total_bookings FROM bookings")
        total_bookings = cursor.fetchone()['total_bookings']

        cursor.execute("SELECT SUM(amount) AS total_revenue FROM payments WHERE payment_status = 'Paid'")
        rev_res = cursor.fetchone()
        total_revenue = rev_res['total_revenue'] if rev_res['total_revenue'] else 0.00

        cursor.execute("""
            SELECT b.booking_id, p.passenger_name, t.trip_id, r.source, r.destination, b.seat_number, b.booking_status, b.booking_date
            FROM bookings b
            JOIN passengers p ON b.passenger_id = p.passenger_id
            JOIN trips t ON b.trip_id = t.trip_id
            JOIN routes r ON t.route_id = r.route_id
            ORDER BY b.booking_date DESC LIMIT 5
        """)
        recent_bookings = cursor.fetchall()

        cursor.execute("""
            SELECT tr.trip_id, v.vehicle_number, d.driver_name, r.source, r.destination, tr.departure_time, tr.trip_status
            FROM trips tr
            JOIN vehicles v ON tr.vehicle_id = v.vehicle_id
            JOIN drivers d ON tr.driver_id = d.driver_id
            JOIN routes r ON tr.route_id = r.route_id
            ORDER BY tr.departure_time DESC LIMIT 5
        """)
        recent_trips = cursor.fetchall()

        return jsonify({
            "total_vehicles": total_vehicles,
            "total_drivers": total_drivers,
            "total_trips": total_trips,
            "total_bookings": total_bookings,
            "total_revenue": float(total_revenue),
            "recent_bookings": recent_bookings,
            "recent_trips": recent_trips
        })
    except Error as e:
        return jsonify({"error": str(e)}), 500
    finally:
        cursor.close()
        conn.close()


# ========================================================
# B. VEHICLES API
# ========================================================
@app.route('/api/vehicles', methods=['GET'])
def get_vehicles():
    conn = get_db_connection()
    if not conn: return jsonify({"error": "DB connection failed"}), 500
    cursor = conn.cursor(dictionary=True)
    try:
        search = request.args.get('search', '')
        if search:
            query = "SELECT * FROM vehicles WHERE vehicle_number LIKE %s OR vehicle_type LIKE %s OR status LIKE %s"
            val = (f"%{search}%", f"%{search}%", f"%{search}%")
            cursor.execute(query, val)
        else:
            cursor.execute("SELECT * FROM vehicles ORDER BY vehicle_id DESC")
        return jsonify(cursor.fetchall())
    finally:
        cursor.close(); conn.close()

@app.route('/api/vehicles', methods=['POST'])
def add_vehicle():
    data = request.json
    conn = get_db_connection()
    if not conn: return jsonify({"error": "DB connection failed"}), 500
    cursor = conn.cursor()
    try:
        cursor.execute(
            "INSERT INTO vehicles (vehicle_number, vehicle_type, capacity, status) VALUES (%s, %s, %s, %s)",
            (data['vehicle_number'], data['vehicle_type'], data['capacity'], data.get('status', 'Available'))
        )
        conn.commit()
        return jsonify({"message": "Vehicle added successfully", "id": cursor.lastrowid}), 201
    except Error as e:
        return jsonify({"error": str(e)}), 400
    finally:
        cursor.close(); conn.close()

@app.route('/api/vehicles/<int:id>', methods=['PUT'])
def update_vehicle(id):
    data = request.json
    conn = get_db_connection()
    if not conn: return jsonify({"error": "DB connection failed"}), 500
    cursor = conn.cursor()
    try:
        cursor.execute(
            "UPDATE vehicles SET vehicle_number=%s, vehicle_type=%s, capacity=%s, status=%s WHERE vehicle_id=%s",
            (data['vehicle_number'], data['vehicle_type'], data['capacity'], data['status'], id)
        )
        conn.commit()
        return jsonify({"message": "Vehicle updated successfully"})
    except Error as e:
        return jsonify({"error": str(e)}), 400
    finally:
        cursor.close(); conn.close()

@app.route('/api/vehicles/<int:id>', methods=['DELETE'])
def delete_vehicle(id):
    conn = get_db_connection()
    if not conn: return jsonify({"error": "DB connection failed"}), 500
    cursor = conn.cursor()
    try:
        cursor.execute("DELETE FROM vehicles WHERE vehicle_id=%s", (id,))
        conn.commit()
        return jsonify({"message": "Vehicle deleted successfully"})
    except Error as e:
        return jsonify({"error": "Cannot delete vehicle because it is assigned to an active trip or booking."}), 400
    finally:
        cursor.close(); conn.close()


# ========================================================
# C. DRIVERS API
# ========================================================
@app.route('/api/drivers', methods=['GET'])
def get_drivers():
    conn = get_db_connection()
    if not conn: return jsonify({"error": "DB connection failed"}), 500
    cursor = conn.cursor(dictionary=True)
    try:
        search = request.args.get('search', '')
        if search:
            cursor.execute("SELECT * FROM drivers WHERE driver_name LIKE %s OR phone LIKE %s OR license_number LIKE %s", (f"%{search}%", f"%{search}%", f"%{search}%"))
        else:
            cursor.execute("SELECT * FROM drivers ORDER BY driver_id DESC")
        return jsonify(cursor.fetchall())
    finally:
        cursor.close(); conn.close()

@app.route('/api/drivers', methods=['POST'])
def add_driver():
    data = request.json
    conn = get_db_connection()
    if not conn: return jsonify({"error": "DB connection failed"}), 500
    cursor = conn.cursor()
    try:
        cursor.execute(
            "INSERT INTO drivers (driver_name, phone, license_number, experience, status) VALUES (%s, %s, %s, %s, %s)",
            (data['driver_name'], data['phone'], data['license_number'], data['experience'], data.get('status', 'Available'))
        )
        conn.commit()
        return jsonify({"message": "Driver added successfully", "id": cursor.lastrowid}), 201
    except Error as e:
        return jsonify({"error": str(e)}), 400
    finally:
        cursor.close(); conn.close()

@app.route('/api/drivers/<int:id>', methods=['PUT'])
def update_driver(id):
    data = request.json
    conn = get_db_connection()
    if not conn: return jsonify({"error": "DB connection failed"}), 500
    cursor = conn.cursor()
    try:
        cursor.execute(
            "UPDATE drivers SET driver_name=%s, phone=%s, license_number=%s, experience=%s, status=%s WHERE driver_id=%s",
            (data['driver_name'], data['phone'], data['license_number'], data['experience'], data['status'], id)
        )
        conn.commit()
        return jsonify({"message": "Driver updated successfully"})
    except Error as e:
        return jsonify({"error": str(e)}), 400
    finally:
        cursor.close(); conn.close()

@app.route('/api/drivers/<int:id>', methods=['DELETE'])
def delete_driver(id):
    conn = get_db_connection()
    if not conn: return jsonify({"error": "DB connection failed"}), 500
    cursor = conn.cursor()
    try:
        cursor.execute("DELETE FROM drivers WHERE driver_id=%s", (id,))
        conn.commit()
        return jsonify({"message": "Driver deleted successfully"})
    except Error as e:
        return jsonify({"error": "Cannot delete driver assigned to an existing trip."}), 400
    finally:
        cursor.close(); conn.close()


# ========================================================
# D. ROUTES API
# ========================================================
@app.route('/api/routes', methods=['GET'])
def get_routes():
    conn = get_db_connection()
    if not conn: return jsonify({"error": "DB connection failed"}), 500
    cursor = conn.cursor(dictionary=True)
    try:
        search = request.args.get('search', '')
        if search:
            cursor.execute("SELECT * FROM routes WHERE source LIKE %s OR destination LIKE %s", (f"%{search}%", f"%{search}%"))
        else:
            cursor.execute("SELECT * FROM routes ORDER BY route_id DESC")
        return jsonify(cursor.fetchall())
    finally:
        cursor.close(); conn.close()

@app.route('/api/routes', methods=['POST'])
def add_route():
    data = request.json
    conn = get_db_connection()
    if not conn: return jsonify({"error": "DB connection failed"}), 500
    cursor = conn.cursor()
    try:
        cursor.execute(
            "INSERT INTO routes (source, destination, distance, estimated_duration) VALUES (%s, %s, %s, %s)",
            (data['source'], data['destination'], data['distance'], data['estimated_duration'])
        )
        conn.commit()
        return jsonify({"message": "Route added successfully", "id": cursor.lastrowid}), 201
    except Error as e:
        return jsonify({"error": str(e)}), 400
    finally:
        cursor.close(); conn.close()

@app.route('/api/routes/<int:id>', methods=['PUT'])
def update_route(id):
    data = request.json
    conn = get_db_connection()
    if not conn: return jsonify({"error": "DB connection failed"}), 500
    cursor = conn.cursor()
    try:
        cursor.execute(
            "UPDATE routes SET source=%s, destination=%s, distance=%s, estimated_duration=%s WHERE route_id=%s",
            (data['source'], data['destination'], data['distance'], data['estimated_duration'], id)
        )
        conn.commit()
        return jsonify({"message": "Route updated successfully"})
    except Error as e:
        return jsonify({"error": str(e)}), 400
    finally:
        cursor.close(); conn.close()

@app.route('/api/routes/<int:id>', methods=['DELETE'])
def delete_route(id):
    conn = get_db_connection()
    if not conn: return jsonify({"error": "DB connection failed"}), 500
    cursor = conn.cursor()
    try:
        cursor.execute("DELETE FROM routes WHERE route_id=%s", (id,))
        conn.commit()
        return jsonify({"message": "Route deleted successfully"})
    except Error as e:
        return jsonify({"error": "Cannot delete route used in existing trips."}), 400
    finally:
        cursor.close(); conn.close()


# ========================================================
# E. TRIPS API
# ========================================================
@app.route('/api/trips', methods=['GET'])
def get_trips():
    conn = get_db_connection()
    if not conn: return jsonify({"error": "DB connection failed"}), 500
    cursor = conn.cursor(dictionary=True)
    try:
        cursor.execute("""
            SELECT tr.*, v.vehicle_number, d.driver_name, r.source, r.destination 
            FROM trips tr
            JOIN vehicles v ON tr.vehicle_id = v.vehicle_id
            JOIN drivers d ON tr.driver_id = d.driver_id
            JOIN routes r ON tr.route_id = r.route_id
            ORDER BY tr.trip_id DESC
        """)
        return jsonify(cursor.fetchall())
    finally:
        cursor.close(); conn.close()

@app.route('/api/trips', methods=['POST'])
def add_trip():
    data = request.json
    conn = get_db_connection()
    if not conn: return jsonify({"error": "DB connection failed"}), 500
    cursor = conn.cursor()
    try:
        cursor.execute(
            "INSERT INTO trips (vehicle_id, driver_id, route_id, departure_time, arrival_time, trip_status) VALUES (%s, %s, %s, %s, %s, %s)",
            (data['vehicle_id'], data['driver_id'], data['route_id'], data['departure_time'], data['arrival_time'], data.get('trip_status', 'Scheduled'))
        )
        conn.commit()
        return jsonify({"message": "Trip created successfully", "id": cursor.lastrowid}), 201
    except Error as e:
        return jsonify({"error": str(e)}), 400
    finally:
        cursor.close(); conn.close()

@app.route('/api/trips/<int:id>', methods=['PUT'])
def update_trip(id):
    data = request.json
    conn = get_db_connection()
    if not conn: return jsonify({"error": "DB connection failed"}), 500
    cursor = conn.cursor()
    try:
        cursor.execute(
            "UPDATE trips SET vehicle_id=%s, driver_id=%s, route_id=%s, departure_time=%s, arrival_time=%s, trip_status=%s WHERE trip_id=%s",
            (data['vehicle_id'], data['driver_id'], data['route_id'], data['departure_time'], data['arrival_time'], data['trip_status'], id)
        )
        conn.commit()
        return jsonify({"message": "Trip updated successfully"})
    except Error as e:
        return jsonify({"error": str(e)}), 400
    finally:
        cursor.close(); conn.close()

@app.route('/api/trips/<int:id>', methods=['DELETE'])
def delete_trip(id):
    conn = get_db_connection()
    if not conn: return jsonify({"error": "DB connection failed"}), 500
    cursor = conn.cursor()
    try:
        cursor.execute("DELETE FROM trips WHERE trip_id=%s", (id,))
        conn.commit()
        return jsonify({"message": "Trip deleted successfully"})
    except Error as e:
        return jsonify({"error": "Cannot delete trip with existing bookings."}), 400
    finally:
        cursor.close(); conn.close()


# ========================================================
# F. PASSENGERS API
# ========================================================
@app.route('/api/passengers', methods=['GET'])
def get_passengers():
    conn = get_db_connection()
    if not conn: return jsonify({"error": "DB connection failed"}), 500
    cursor = conn.cursor(dictionary=True)
    try:
        search = request.args.get('search', '')
        if search:
            cursor.execute("SELECT * FROM passengers WHERE passenger_name LIKE %s OR phone LIKE %s OR email LIKE %s", (f"%{search}%", f"%{search}%", f"%{search}%"))
        else:
            cursor.execute("SELECT * FROM passengers ORDER BY passenger_id DESC")
        return jsonify(cursor.fetchall())
    finally:
        cursor.close(); conn.close()

@app.route('/api/passengers', methods=['POST'])
def add_passenger():
    data = request.json
    conn = get_db_connection()
    if not conn: return jsonify({"error": "DB connection failed"}), 500
    cursor = conn.cursor()
    try:
        cursor.execute(
            "INSERT INTO passengers (passenger_name, phone, email) VALUES (%s, %s, %s)",
            (data['passenger_name'], data['phone'], data['email'])
        )
        conn.commit()
        return jsonify({"message": "Passenger registered successfully", "id": cursor.lastrowid}), 201
    except Error as e:
        return jsonify({"error": str(e)}), 400
    finally:
        cursor.close(); conn.close()

@app.route('/api/passengers/<int:id>', methods=['PUT'])
def update_passenger(id):
    data = request.json
    conn = get_db_connection()
    if not conn: return jsonify({"error": "DB connection failed"}), 500
    cursor = conn.cursor()
    try:
        cursor.execute(
            "UPDATE passengers SET passenger_name=%s, phone=%s, email=%s WHERE passenger_id=%s",
            (data['passenger_name'], data['phone'], data['email'], id)
        )
        conn.commit()
        return jsonify({"message": "Passenger updated successfully"})
    except Error as e:
        return jsonify({"error": str(e)}), 400
    finally:
        cursor.close(); conn.close()

@app.route('/api/passengers/<int:id>', methods=['DELETE'])
def delete_passenger(id):
    conn = get_db_connection()
    if not conn: return jsonify({"error": "DB connection failed"}), 500
    cursor = conn.cursor()
    try:
        cursor.execute("DELETE FROM passengers WHERE passenger_id=%s", (id,))
        conn.commit()
        return jsonify({"message": "Passenger deleted successfully"})
    except Error as e:
        return jsonify({"error": "Cannot delete passenger with active bookings."}), 400
    finally:
        cursor.close(); conn.close()


# ========================================================
# G. BOOKINGS API
# ========================================================
@app.route('/api/bookings', methods=['GET'])
def get_bookings():
    conn = get_db_connection()
    if not conn: return jsonify({"error": "DB connection failed"}), 500
    cursor = conn.cursor(dictionary=True)
    try:
        cursor.execute("""
            SELECT b.*, p.passenger_name, t.trip_id, r.source, r.destination 
            FROM bookings b
            JOIN passengers p ON b.passenger_id = p.passenger_id
            JOIN trips t ON b.trip_id = t.trip_id
            JOIN routes r ON t.route_id = r.route_id
            ORDER BY b.booking_id DESC
        """)
        return jsonify(cursor.fetchall())
    finally:
        cursor.close(); conn.close()

@app.route('/api/bookings', methods=['POST'])
def add_booking():
    data = request.json
    conn = get_db_connection()
    if not conn: return jsonify({"error": "DB connection failed"}), 500
    cursor = conn.cursor()
    try:
        cursor.execute(
            "INSERT INTO bookings (passenger_id, trip_id, seat_number, booking_status) VALUES (%s, %s, %s, %s)",
            (data['passenger_id'], data['trip_id'], data['seat_number'], data.get('booking_status', 'Confirmed'))
        )
        conn.commit()
        return jsonify({"message": "Booking created successfully", "id": cursor.lastrowid}), 201
    except Error as e:
        return jsonify({"error": str(e)}), 400
    finally:
        cursor.close(); conn.close()

@app.route('/api/bookings/<int:id>', methods=['PUT'])
def update_booking(id):
    data = request.json
    conn = get_db_connection()
    if not conn: return jsonify({"error": "DB connection failed"}), 500
    cursor = conn.cursor()
    try:
        cursor.execute(
            "UPDATE bookings SET passenger_id=%s, trip_id=%s, seat_number=%s, booking_status=%s WHERE booking_id=%s",
            (data['passenger_id'], data['trip_id'], data['seat_number'], data['booking_status'], id)
        )
        conn.commit()
        return jsonify({"message": "Booking updated successfully"})
    except Error as e:
        return jsonify({"error": str(e)}), 400
    finally:
        cursor.close(); conn.close()

@app.route('/api/bookings/<int:id>', methods=['DELETE'])
def delete_booking(id):
    conn = get_db_connection()
    if not conn: return jsonify({"error": "DB connection failed"}), 500
    cursor = conn.cursor()
    try:
        cursor.execute("DELETE FROM bookings WHERE booking_id=%s", (id,))
        conn.commit()
        return jsonify({"message": "Booking cancelled/deleted successfully"})
    except Error as e:
        return jsonify({"error": str(e)}), 400
    finally:
        cursor.close(); conn.close()


# ========================================================
# H. PAYMENTS API
# ========================================================
@app.route('/api/payments', methods=['GET'])
def get_payments():
    conn = get_db_connection()
    if not conn: return jsonify({"error": "DB connection failed"}), 500
    cursor = conn.cursor(dictionary=True)
    try:
        cursor.execute("""
            SELECT py.*, b.booking_id, p.passenger_name 
            FROM payments py
            JOIN bookings b ON py.booking_id = b.booking_id
            JOIN passengers p ON b.passenger_id = p.passenger_id
            ORDER BY py.payment_id DESC
        """)
        return jsonify(cursor.fetchall())
    finally:
        cursor.close(); conn.close()

@app.route('/api/payments', methods=['POST'])
def add_payment():
    data = request.json
    conn = get_db_connection()
    if not conn: return jsonify({"error": "DB connection failed"}), 500
    cursor = conn.cursor()
    try:
        cursor.execute(
            "INSERT INTO payments (booking_id, amount, payment_method, payment_status) VALUES (%s, %s, %s, %s)",
            (data['booking_id'], data['amount'], data['payment_method'], data.get('payment_status', 'Paid'))
        )
        conn.commit()
        return jsonify({"message": "Payment recorded successfully", "id": cursor.lastrowid}), 201
    except Error as e:
        return jsonify({"error": str(e)}), 400
    finally:
        cursor.close(); conn.close()

@app.route('/api/payments/<int:id>', methods=['PUT'])
def update_payment(id):
    data = request.json
    conn = get_db_connection()
    if not conn: return jsonify({"error": "DB connection failed"}), 500
    cursor = conn.cursor()
    try:
        cursor.execute(
            "UPDATE payments SET booking_id=%s, amount=%s, payment_method=%s, payment_status=%s WHERE payment_id=%s",
            (data['booking_id'], data['amount'], data['payment_method'], data['payment_status'], id)
        )
        conn.commit()
        return jsonify({"message": "Payment updated successfully"})
    except Error as e:
        return jsonify({"error": str(e)}), 400
    finally:
        cursor.close(); conn.close()

@app.route('/api/payments/<int:id>', methods=['DELETE'])
def delete_payment(id):
    conn = get_db_connection()
    if not conn: return jsonify({"error": "DB connection failed"}), 500
    cursor = conn.cursor()
    try:
        cursor.execute("DELETE FROM payments WHERE payment_id=%s", (id,))
        conn.commit()
        return jsonify({"message": "Payment deleted successfully"})
    except Error as e:
        return jsonify({"error": str(e)}), 400
    finally:
        cursor.close(); conn.close()


if __name__ == '__main__':
    app.run(debug=True, port=5000)