import pymysql
import os
from dotenv import load_dotenv
import sys
import time

def create_database_connection(host, user, password):
    """Create a connection to MySQL server"""
    try:
        connection = pymysql.connect(
            host=host,
            user=user,
            password=password
        )
        return connection
    except pymysql.Error as e:
        print(f"Error connecting to MySQL server: {e}")
        sys.exit(1)

def setup_database():
    """Set up the database, tables, and user"""
    # Load environment variables
    load_dotenv()
    
    # Get root credentials from environment or use defaults
    root_host = os.getenv('DB_HOST', 'localhost')
    root_user = os.getenv('DB_ROOT_USER', 'root')
    root_password = os.getenv('DB_ROOT_PASSWORD', '')
    
    # Get application database credentials
    db_name = os.getenv('DB_NAME', 'dashboard_db')
    db_user = os.getenv('DB_USER', 'dashboard_admin')
    db_password = os.getenv('DB_PASSWORD', 'your_secure_password')
    
    print("Starting database setup...")
    
    try:
        # Connect to MySQL server as root
        connection = create_database_connection(root_host, root_user, root_password)
        cursor = connection.cursor()
        
        # Create database if it doesn't exist
        print(f"Creating database '{db_name}'...")
        cursor.execute(f"CREATE DATABASE IF NOT EXISTS {db_name}")
        print(f"Database '{db_name}' created successfully.")
        
        # Use the database
        cursor.execute(f"USE {db_name}")
        
        # Create admin table
        print("Creating admin table...")
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS admin (
                id INT AUTO_INCREMENT PRIMARY KEY,
                username VARCHAR(50) NOT NULL UNIQUE,
                password_hash VARCHAR(255) NOT NULL,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        """)
        print("Admin table created successfully.")
        
        # Create players table
        print("Creating players table...")
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS players (
                id INT AUTO_INCREMENT PRIMARY KEY,
                name VARCHAR(100) NOT NULL,
                age INT NOT NULL,
                weight DECIMAL(5,2) NOT NULL,
                height DECIMAL(5,2) NOT NULL,
                gender CHAR(1) NOT NULL CHECK (gender IN ('M', 'F')),
                image_path VARCHAR(255),
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                device_id INT NULL
            )
        """)
        print("Players table created successfully.")
        
        # Create devices table
        print("Creating devices table...")
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS devices (
                id INT AUTO_INCREMENT PRIMARY KEY,
                device_id VARCHAR(3) NOT NULL UNIQUE,
                assigned_to INT NULL,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        """)
        print("Devices table created successfully.")
        
        # Add foreign keys to connect tables
        print("Adding foreign keys to tables...")
        cursor.execute("""
            ALTER TABLE devices 
            ADD CONSTRAINT fk_assigned_to
            FOREIGN KEY (assigned_to) REFERENCES players(id) ON DELETE SET NULL
        """)
        
        cursor.execute("""
            ALTER TABLE players 
            ADD CONSTRAINT fk_device 
            FOREIGN KEY (device_id) REFERENCES devices(id) ON DELETE SET NULL
        """)
        print("Foreign keys added successfully.")
        
        # Create application user if it doesn't exist
        print(f"Creating database user '{db_user}'...")
        cursor.execute(f"CREATE USER IF NOT EXISTS '{db_user}'@'localhost' IDENTIFIED BY '{db_password}'")
        
        # Grant privileges to the user
        print(f"Granting privileges to '{db_user}'...")
        cursor.execute(f"GRANT ALL PRIVILEGES ON {db_name}.* TO '{db_user}'@'localhost'")
        cursor.execute("FLUSH PRIVILEGES")
        print(f"User '{db_user}' created and privileges granted successfully.")
        
        # Commit changes
        connection.commit()
        print("\nDatabase setup completed successfully!")
        
    except pymysql.Error as e:
        print(f"Error during database setup: {e}")
        sys.exit(1)
    finally:
        if 'connection' in locals():
            connection.close()
            print("Database connection closed.")

def verify_setup():
    """Verify the database setup by testing the connection with the application user"""
    load_dotenv()
    
    db_host = os.getenv('DB_HOST', 'localhost')
    db_user = os.getenv('DB_USER', 'dashboard_admin')
    db_password = os.getenv('DB_PASSWORD', 'your_secure_password')
    db_name = os.getenv('DB_NAME', 'dashboard_db')
    
    print("\nVerifying database setup...")
    
    try:
        # Try to connect with the application user
        connection = pymysql.connect(
            host=db_host,
            user=db_user,
            password=db_password,
            database=db_name
        )
        cursor = connection.cursor()
        
        # Test query to verify access
        cursor.execute("SHOW TABLES")
        tables = cursor.fetchall()
        
        print("Verification successful! Found tables:")
        for table in tables:
            print(f"- {table[0]}")
            
    except pymysql.Error as e:
        print(f"Verification failed: {e}")
        sys.exit(1)
    finally:
        if 'connection' in locals():
            connection.close()

if __name__ == "__main__":
    print("=== Database Setup Script ===")
    print("This script will:")
    print("1. Create the database if it doesn't exist")
    print("2. Create necessary tables")
    print("3. Create and configure the database user")
    print("4. Verify the setup")
    print("\nPress Ctrl+C to cancel (5 seconds)...")
    
    try:
        time.sleep(5)
    except KeyboardInterrupt:
        print("\nSetup cancelled by user.")
        sys.exit(0)
    
    setup_database()
    verify_setup() 