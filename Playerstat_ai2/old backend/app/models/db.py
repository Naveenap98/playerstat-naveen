import pymysql
from pymysql.cursors import DictCursor
import os
from dotenv import load_dotenv

load_dotenv()

class Database:
    def __init__(self):
        self.connection = None
        self.connect()

    def connect(self):
        try:
            self.connection = pymysql.connect(
                host=os.getenv('DB_HOST', 'localhost'),
                user=os.getenv('DB_USER', 'dashboard_admin'),
                password=os.getenv('DB_PASSWORD', ''),
                database=os.getenv('DB_NAME', 'dashboard_db'),
                cursorclass=DictCursor,
                charset='utf8mb4'
            )
        except Exception as e:
            print(f"Database connection error: {str(e)}")
            raise

    def ensure_connection(self):
        try:
            if self.connection is None or not self.connection.open:
                self.connect()
            self.connection.ping(reconnect=True)
        except Exception as e:
            print(f"Database reconnection error: {str(e)}")
            self.connect()

    def query(self, sql, params=None):
        try:
            self.ensure_connection()
            with self.connection.cursor() as cursor:
                cursor.execute(sql, params or ())
                return cursor.fetchall()
        except Exception as e:
            print(f"Database query error: {str(e)}")
            self.ensure_connection()
            raise

    def execute(self, sql, params=None):
        try:
            self.ensure_connection()
            with self.connection.cursor() as cursor:
                cursor.execute(sql, params or ())
                self.connection.commit()
        except Exception as e:
            print(f"Database execute error: {str(e)}")
            self.connection.rollback()
            self.ensure_connection()
            raise

    def __del__(self):
        if self.connection and self.connection.open:
            self.connection.close()

# Create a single database instance
db = Database()


