# Player Management System

A comprehensive player management system with real-time sensor data tracking and player information management.

## Features

- Real-time sensor data monitoring
- Player management (Add, View, Delete)
- MQTT integration for live data
- MariaDB database integration
- Modern UI with responsive design

## Prerequisites

- Python 3.8 or higher
- Node.js 14 or higher
- MariaDB
- MQTT Broker (optional for sensor data)

## Installation

### 1. Database Setup

You can set up the database in two ways:

#### Option 1: Automated Setup (Recommended)

1. Create a `.env` file in the backend directory with the following content:
```
DB_HOST=localhost
DB_ROOT_USER=root
DB_ROOT_PASSWORD=your_root_password
DB_NAME=dashboard_db
DB_USER=dashboard_admin
DB_PASSWORD=your_secure_password
```

2. Run the automated setup script:
```bash
cd backend
python setup_database.py
```

The script will:
- Create the database
- Create necessary tables
- Create and configure the database user
- Verify the setup

#### Option 2: Manual Setup

If you prefer to set up the database manually, run these SQL commands:

```sql
-- Create the database
CREATE DATABASE dashboard_db;

-- Use the database
USE dashboard_db;

-- Create admin table
CREATE TABLE admin (
    id INT AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(50) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create players table
CREATE TABLE players (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    age INT NOT NULL,
    weight DECIMAL(5,2) NOT NULL,
    height DECIMAL(5,2) NOT NULL,
    gender CHAR(1) NOT NULL CHECK (gender IN ('M', 'F')),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create and configure database user
CREATE USER 'dashboard_admin'@'localhost' IDENTIFIED BY 'your_secure_password';
GRANT ALL PRIVILEGES ON dashboard_db.* TO 'dashboard_admin'@'localhost';
FLUSH PRIVILEGES;
```

### 2. Backend Setup

1. Navigate to the backend directory:
```bash
cd backend
```

2. Create and activate virtual environment:
```bash
python -m venv venv
# On Windows:
.\venv\Scripts\activate
# On Unix/MacOS:
source venv/bin/activate
```

3. Install required packages:
```bash
pip install flask flask-cors flask-jwt-extended pymysql python-dotenv
```

4. Create a `.env` file in the backend directory:
```
DB_HOST=localhost
DB_USER=dashboard_admin
DB_PASSWORD=your_secure_password
DB_NAME=dashboard_db
JWT_SECRET_KEY=your-secret-key-here
```

5. Start the backend server:
```bash
python run.py
```

### 3. Frontend Setup

1. Navigate to the frontend directory:
```bash
cd frontend
```

2. Install dependencies:
```bash
npm install
```

3. Start the development server:
```bash
npm start
```

## Usage

### Player Management

1. **Adding a Player**
   - Click "Add New Player" button
   - Fill in the required information:
     - Name
     - Age (in years)
     - Weight (in kg)
     - Height (in cm)
     - Gender (M/F)
   - Click "Add Player" to save

2. **Viewing Players**
   - Click "View Players" button
   - A modal will show all registered players
   - Each player card displays:
     - Name
     - Age
     - Weight
     - Height
     - Gender

3. **Deleting a Player**
   - Click "View Players" button
   - Click the × button on the player card you want to delete
   - Confirm deletion in the popup dialog

### Sensor Data Monitoring

The system supports real-time monitoring of various sensor data:
- Accelerometer
- Gyroscope
- Magnetometer
- Environmental sensors (temperature, humidity, pressure)
- Health metrics (heart rate, SpO2, body temperature)
- Battery level
- LPS anchor distances

## API Endpoints

### Players API

- `GET /api/players` - Get all players
- `POST /api/players` - Add a new player
- `DELETE /api/players/<player_id>` - Delete a player

## Project Structure

```
project/
├── backend/
│   ├── app/
│   │   ├── models/
│   │   │   └── db.py
│   │   ├── routes/
│   │   │   └── players.py
│   │   └── __init__.py
│   ├── venv/
│   ├── .env
│   └── run.py
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── TestMode.js
│   │   │   └── SensorDashboard.css
│   │   └── services/
│   │       └── api.js
│   └── package.json
└── README.md
```

## Troubleshooting

1. **Database Connection Issues**
   - Verify MariaDB is running
   - Check database credentials in `.env`
   - Ensure database and tables are created

2. **Backend Server Issues**
   - Check if all required packages are installed
   - Verify virtual environment is activated
   - Check for any error messages in the console

3. **Frontend Issues**
   - Clear browser cache
   - Check browser console for errors
   - Verify API endpoints are accessible

## Contributing

1. Fork the repository
2. Create a feature branch
3. Commit your changes
4. Push to the branch
5. Create a Pull Request

## License

This project is licensed under the MIT License. 