from flask import Blueprint, jsonify
import os

config_bp = Blueprint('config', __name__, url_prefix='/api')

@config_bp.route('/config', methods=['GET'])
def get_config():
    # Get the server's IP address
    ip_address = os.popen('hostname -I').read().strip().split()[0]  # Get first IP if multiple
    
    # Get the port from environment or use default
    port = os.environ.get('FLASK_PORT', 5000)
    
    return jsonify({
        'apiUrl': f'http://{ip_address}:{port}/api'
    })