from flask import Blueprint, request, jsonify
from flask_jwt_extended import create_access_token
from app.models.admin import Admin

auth_bp = Blueprint('auth', __name__, url_prefix='/api/auth')

@auth_bp.route('/login', methods=['POST'])
def login():
    if not request.is_json:
        return jsonify({"error": "Missing JSON in request"}), 400
    
    username = request.json.get('username', None)
    password = request.json.get('password', None)
    
    if not username or not password:
        return jsonify({"error": "Missing username or password"}), 400
    
    admin = Admin.get_by_username(username)
    
    if not admin or not Admin.verify_password(admin['password_hash'], password):
        return jsonify({"error": "Invalid username or password"}), 401
    
    access_token = create_access_token(identity=admin['id'])
    return jsonify(access_token=access_token), 200