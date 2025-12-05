from flask import Flask, send_from_directory
from flask_cors import CORS
from flask_jwt_extended import JWTManager
import os
from dotenv import load_dotenv

# Load environment variables
load_dotenv()

def create_app():
    app = Flask(__name__)
    
    # Configure app
    app.config['JWT_SECRET_KEY'] = os.environ.get('JWT_SECRET_KEY', 'default-dev-key')
    app.config['JWT_ACCESS_TOKEN_EXPIRES'] = 3600  # 1 hour
    
    # Initialize extensions
    CORS(app, supports_credentials=True, origins=["http://localhost:3000", "http://acuforeasw", "http://192.168.5.130"])
    jwt = JWTManager(app)
    
    # Configure upload folder
    UPLOAD_FOLDER = os.path.join(os.path.dirname(os.path.dirname(__file__)), 'uploads')
    app.config['UPLOAD_FOLDER'] = UPLOAD_FOLDER
    
    # Create upload folder if it doesn't exist
    os.makedirs(UPLOAD_FOLDER, exist_ok=True)
    
    # Set proper permissions for the upload folder
    try:
        os.chmod(UPLOAD_FOLDER, 0o777)  # Give full read/write/execute permissions
    except Exception as e:
        print(f"Warning: Could not set permissions on upload folder: {e}")
    
    # Serve static files from uploads directory
    @app.route('/uploads/<path:filename>')
    def serve_upload(filename):
        return send_from_directory(app.config['UPLOAD_FOLDER'], filename)
    
    # Register blueprints
    from app.routes.auth import auth_bp
    from app.routes.dashboard import dashboard_bp
    from app.routes.config import config_bp
    from app.routes.players import players_bp
    from app.routes.devices import devices_bp  # Import the devices blueprint
    from app.routes.report import report_bp  # Import the report blueprint
    
    app.register_blueprint(auth_bp)
    app.register_blueprint(dashboard_bp)
    app.register_blueprint(config_bp)
    app.register_blueprint(players_bp)
    app.register_blueprint(devices_bp)  # Register the devices blueprint
    app.register_blueprint(report_bp)  # Register the report blueprint
    
    return app