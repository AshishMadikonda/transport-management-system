# Transport Management System

A web-based Transport Management System built using Python, Flask, MySQL, HTML, CSS, and JavaScript.

## Overview

The Transport Management System is designed to simplify and organize transport operations through a centralized web application. It provides an interface for managing vehicles, drivers, routes, trips, passengers, bookings, and payments.

## Features

- Dashboard for viewing transport information
- Vehicle management
- Driver management
- Route management
- Trip management
- Passenger management
- Booking management
- Payment management
- MySQL database integration
- Clean and user-friendly interface

## Technologies Used

| Technology | Purpose |
|---|---|
| Python | Application logic |
| Flask | Backend framework |
| MySQL | Database management |
| HTML | Web structure |
| CSS | Styling and layout |
| JavaScript | Frontend functionality |

## Project Structure

```text
Transport-Management-System/
│
├── app.py
├── db.py
├── database.sql
├── requirements.txt
├── .gitignore
│
├── static/
│   ├── css/
│   └── js/
│
├── templates/
│   └── index.html
│
├── screenshots/
├── er_diagram.png
└── Transport_Management_System_IMS_Project_Report.docx
```

## Installation and Setup

### 1. Clone the repository

```bash
git clone https://github.com/AshishMadikonda/transport-management-system.git
```

### 2. Navigate to the project

```bash
cd transport-management-system
```

### 3. Create a virtual environment

```bash
python -m venv venv
```

### 4. Activate the virtual environment

Windows PowerShell:

```powershell
.\venv\Scripts\Activate.ps1
```

### 5. Install dependencies

```bash
pip install -r requirements.txt
```

### 6. Configure MySQL

Create a local `.env` file with your database credentials:

```env
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=your_mysql_password
DB_NAME=transport_management
```

Import the database schema from `database.sql` using MySQL Workbench. **Note:** The SQL script starts by dropping and recreating the database, so back up any existing database before importing.

### 7. Run the application

```bash
python app.py
```

Open your browser and visit:

```text
http://127.0.0.1:5000
```

## Screenshots

The `screenshots/` directory contains images of the application's dashboard and management pages.

## Project Information

- **Project:** Transport Management System
- **Type:** Web Application
- **Database:** MySQL
- **Status:** Running locally

## Author

**Ashish Madikonda**

GitHub: [AshishMadikonda](https://github.com/AshishMadikonda)

---

Built with Python, Flask, and MySQL.
