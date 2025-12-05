import bcrypt
import pymysql
import os

# Hash the password
def hash_password(password):
    salt = bcrypt.gensalt()
    hashed = bcrypt.hashpw(password.encode('utf-8'), salt)
    return hashed.decode('utf-8')

# Connect to the database
connection = pymysql.connect(
    host='localhost',
    user='dashboard_admin',  # Using root to ensure we have permissions
    password='playerstat',  # Replace with your root password
    db='dashboard_db',
    charset='utf8mb4',
    cursorclass=pymysql.cursors.DictCursor
)

try:
    with connection.cursor() as cursor:
        # Hash the password "playerstat"
        password_hash = hash_password("playerstat")
        
        # Insert the admin user
        sql = "INSERT INTO admin (username, password_hash) VALUES (%s, %s)"
        cursor.execute(sql, ('admin', password_hash))
        
    # Commit the changes
    connection.commit()
    print("Admin user created successfully!")
    print(f"Username: admin")
    print(f"Password: playerstat")
    print(f"Hashed password: {password_hash}")

finally:
    connection.close()
