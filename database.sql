-- ========================================================
-- Transport Management System (TMS) - Complete Schema
-- Database: transport_management
-- ========================================================

DROP DATABASE IF EXISTS transport_management;
CREATE DATABASE transport_management CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE transport_management;

-- --------------------------------------------------------
-- 1. Table: vehicles
-- --------------------------------------------------------
CREATE TABLE vehicles (
    vehicle_id INT AUTO_INCREMENT PRIMARY KEY,
    vehicle_number VARCHAR(50) NOT NULL UNIQUE,
    vehicle_type ENUM('Bus', 'Van', 'Minibus', 'Coach', 'Car') NOT NULL DEFAULT 'Bus',
    capacity INT NOT NULL,
    status ENUM('Available', 'On Trip', 'Maintenance', 'Out of Service') NOT NULL DEFAULT 'Available',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- --------------------------------------------------------
-- 2. Table: drivers
-- --------------------------------------------------------
CREATE TABLE drivers (
    driver_id INT AUTO_INCREMENT PRIMARY KEY,
    driver_name VARCHAR(100) NOT NULL,
    phone VARCHAR(20) NOT NULL UNIQUE,
    license_number VARCHAR(50) NOT NULL UNIQUE,
    experience INT NOT NULL DEFAULT 0,
    status ENUM('Available', 'On Trip', 'On Leave', 'Suspended') NOT NULL DEFAULT 'Available',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- --------------------------------------------------------
-- 3. Table: routes
-- --------------------------------------------------------
CREATE TABLE routes (
    route_id INT AUTO_INCREMENT PRIMARY KEY,
    source VARCHAR(100) NOT NULL,
    destination VARCHAR(100) NOT NULL,
    distance DECIMAL(8, 2) NOT NULL COMMENT 'Distance in Kilometers',
    estimated_duration VARCHAR(50) NOT NULL COMMENT 'e.g., 2h 30m',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_route UNIQUE (source, destination)
) ENGINE=InnoDB;

-- --------------------------------------------------------
-- 4. Table: trips
-- --------------------------------------------------------
CREATE TABLE trips (
    trip_id INT AUTO_INCREMENT PRIMARY KEY,
    vehicle_id INT NOT NULL,
    driver_id INT NOT NULL,
    route_id INT NOT NULL,
    departure_time DATETIME NOT NULL,
    arrival_time DATETIME NOT NULL,
    trip_status ENUM('Scheduled', 'In Progress', 'Completed', 'Cancelled') NOT NULL DEFAULT 'Scheduled',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_trips_vehicle FOREIGN KEY (vehicle_id) REFERENCES vehicles(vehicle_id) ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT fk_trips_driver FOREIGN KEY (driver_id) REFERENCES drivers(driver_id) ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT fk_trips_route FOREIGN KEY (route_id) REFERENCES routes(route_id) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB;

-- --------------------------------------------------------
-- 5. Table: passengers
-- --------------------------------------------------------
CREATE TABLE passengers (
    passenger_id INT AUTO_INCREMENT PRIMARY KEY,
    passenger_name VARCHAR(100) NOT NULL,
    phone VARCHAR(20) NOT NULL UNIQUE,
    email VARCHAR(100) NOT NULL UNIQUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- --------------------------------------------------------
-- 6. Table: bookings
-- --------------------------------------------------------
CREATE TABLE bookings (
    booking_id INT AUTO_INCREMENT PRIMARY KEY,
    passenger_id INT NOT NULL,
    trip_id INT NOT NULL,
    booking_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    seat_number INT NOT NULL,
    booking_status ENUM('Confirmed', 'Pending', 'Cancelled') NOT NULL DEFAULT 'Confirmed',
    CONSTRAINT fk_bookings_passenger FOREIGN KEY (passenger_id) REFERENCES passengers(passenger_id) ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT fk_bookings_trip FOREIGN KEY (trip_id) REFERENCES trips(trip_id) ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT uq_trip_seat UNIQUE (trip_id, seat_number)
) ENGINE=InnoDB;

-- --------------------------------------------------------
-- 7. Table: payments
-- --------------------------------------------------------
CREATE TABLE payments (
    payment_id INT AUTO_INCREMENT PRIMARY KEY,
    booking_id INT NOT NULL UNIQUE,
    amount DECIMAL(10, 2) NOT NULL,
    payment_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    payment_method ENUM('Cash', 'Card', 'UPI', 'Net Banking') NOT NULL DEFAULT 'UPI',
    payment_status ENUM('Paid', 'Pending', 'Failed', 'Refunded') NOT NULL DEFAULT 'Paid',
    CONSTRAINT fk_payments_booking FOREIGN KEY (booking_id) REFERENCES bookings(booking_id) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB;

-- ========================================================
-- Realistic Sample Demonstration Data
-- ========================================================

-- Sample Vehicles
INSERT INTO vehicles (vehicle_number, vehicle_type, capacity, status) VALUES
('DL-01-AB-1234', 'Bus', 40, 'Available'),
('DL-01-CD-5678', 'Coach', 50, 'On Trip'),
('MH-02-EF-9012', 'Minibus', 24, 'Available'),
('KA-03-GH-3456', 'Van', 12, 'Maintenance'),
('TN-04-IJ-7890', 'Bus', 45, 'Available');

-- Sample Drivers
INSERT INTO drivers (driver_name, phone, license_number, experience, status) VALUES
('Rajesh Kumar', '9876543210', 'DL-IND-2015-001', 8, 'Available'),
('Amit Sharma', '9876543211', 'DL-IND-2018-045', 5, 'On Trip'),
('Suresh Verma', '9876543212', 'DL-IND-2012-089', 11, 'Available'),
('Manoj Patil', '9876543213', 'MH-IND-2020-012', 3, 'On Leave');

-- Sample Routes
INSERT INTO routes (source, destination, distance, estimated_duration) VALUES
('Delhi', 'Agra', 233.00, '3h 45m'),
('Delhi', 'Jaipur', 280.50, '4h 30m'),
('Mumbai', 'Pune', 150.00, '3h 00m'),
('Bangalore', 'Mysore', 145.00, '2h 45m');

-- Sample Trips
INSERT INTO trips (vehicle_id, driver_id, route_id, departure_time, arrival_time, trip_status) VALUES
(1, 1, 1, '2026-11-25 06:00:00', '2026-11-25 09:45:00', 'Scheduled'),
(2, 2, 2, '2026-11-24 14:00:00', '2026-11-24 18:30:00', 'In Progress'),
(3, 3, 3, '2026-11-23 08:00:00', '2026-11-23 11:00:00', 'Completed'),
(5, 1, 4, '2026-11-26 07:30:00', '2026-11-26 10:15:00', 'Scheduled');

-- Sample Passengers
INSERT INTO passengers (passenger_name, phone, email) VALUES
('Pooja Mehta', '9123456780', 'pooja.mehta@example.com'),
('Vikas Singh', '9123456781', 'vikas.singh@example.com'),
('Ananya Roy', '9123456782', 'ananya.roy@example.com'),
('Rohan Gupta', '9123456783', 'rohan.gupta@example.com'),
('Neha Joshi', '9123456784', 'neha.joshi@example.com');

-- Sample Bookings
INSERT INTO bookings (passenger_id, trip_id, seat_number, booking_status) VALUES
(1, 1, 12, 'Confirmed'),
(2, 1, 14, 'Confirmed'),
(3, 2, 5, 'Confirmed'),
(4, 3, 8, 'Confirmed'),
(5, 4, 3, 'Pending');

-- Sample Payments
INSERT INTO payments (booking_id, amount, payment_method, payment_status) VALUES
(1, 450.00, 'UPI', 'Paid'),
(2, 450.00, 'Card', 'Paid'),
(3, 620.00, 'Net Banking', 'Paid'),
(4, 350.00, 'Cash', 'Paid'),
(5, 500.00, 'UPI', 'Pending');