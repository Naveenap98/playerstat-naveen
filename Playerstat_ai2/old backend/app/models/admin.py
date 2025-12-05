from app.models.db import db
import bcrypt

class Admin:
    @staticmethod
    def get_by_username(username):
        query = "SELECT * FROM admin WHERE username = %s"
        result = db.query(query, (username,))
        return result[0] if result else None
    
    @staticmethod
    def verify_password(password_hash, password):
        return bcrypt.checkpw(password.encode('utf-8'), password_hash.encode('utf-8'))
    
    @staticmethod
    def hash_password(password):
        salt = bcrypt.gensalt()
        hashed = bcrypt.hashpw(password.encode('utf-8'), salt)
        return hashed.decode('utf-8')