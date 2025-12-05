from flask import Blueprint, request, jsonify, current_app
from app.models.db import db
import os
from werkzeug.utils import secure_filename
import time
import logging

players_bp = Blueprint('players', __name__)

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# Configure upload folder
ALLOWED_EXTENSIONS = {'png', 'jpg', 'jpeg', 'gif'}

# Create upload folder if it doesn't exist
def ensure_upload_folder():
    upload_folder = os.path.join(current_app.config['UPLOAD_FOLDER'], 'player_images')
    logger.info(f"Ensuring upload folder exists at: {upload_folder}")
    try:
        os.makedirs(upload_folder, exist_ok=True)
        # Set permissions after creation
        os.chmod(upload_folder, 0o777)
        logger.info(f"Upload folder created/verified with permissions: {oct(os.stat(upload_folder).st_mode)[-3:]}")
        return upload_folder
    except Exception as e:
        logger.error(f"Error creating/verifying upload folder: {str(e)}")
        raise

def allowed_file(filename):
    return '.' in filename and filename.rsplit('.', 1)[1].lower() in ALLOWED_EXTENSIONS

@players_bp.route('/api/players', methods=['GET'])
def get_players():
    try:
        players = db.query("SELECT * FROM players ORDER BY created_at DESC")
        return jsonify(players)
    except Exception as e:
        logger.error(f"Error getting players: {str(e)}")
        return jsonify({"error": str(e)}), 500

@players_bp.route('/api/players', methods=['POST'])
def add_player():
    try:
        # Get form data
        name = request.form.get('name')
        age = request.form.get('age')
        weight = request.form.get('weight')
        height = request.form.get('height')
        gender = request.form.get('gender')
        position = request.form.get('position')
        jersey_number = request.form.get('jerseyNumber')
        country = request.form.get('country')
        
        logger.info(f"Adding new player: {name}")
        
        # Validate required fields
        required_fields = ['name', 'age', 'weight', 'height', 'gender', 'position', 'jerseyNumber', 'country']
        for field in required_fields:
            if not request.form.get(field):
                logger.error(f"Missing required field: {field}")
                return jsonify({"error": f"Missing required field: {field}"}), 400
        
        # Validate gender
        if gender not in ['M', 'F']:
            logger.error(f"Invalid gender value: {gender}")
            return jsonify({"error": "Gender must be 'M' or 'F'"}), 400
        
        # Validate jersey_number is integer
        try:
            jersey_number = int(jersey_number)
        except (ValueError, TypeError):
            logger.error(f"Invalid jersey number: {jersey_number}")
            return jsonify({"error": "Jersey number must be an integer"}), 400
            
        # Handle image upload
        image_path = None
        if 'image' in request.files:
            file = request.files['image']
            if file and allowed_file(file.filename):
                filename = secure_filename(file.filename)
                # Create unique filename using timestamp
                filename = f"{int(time.time())}_{filename}"
                upload_folder = ensure_upload_folder()
                file_path = os.path.join(upload_folder, filename)
                
                logger.info(f"Saving image to: {file_path}")
                try:
                    file.save(file_path)
                    # Verify file was saved
                    if os.path.exists(file_path):
                        logger.info(f"Image saved successfully. Size: {os.path.getsize(file_path)} bytes")
                        image_path = filename
                    else:
                        logger.error("File was not saved successfully")
                except Exception as e:
                    logger.error(f"Error saving file: {str(e)}")
                    raise
            else:
                logger.warning(f"Invalid file type or no file provided: {file.filename if file else 'No file'}")
        
        # Insert player
        sql = """
            INSERT INTO players (name, age, weight, height, gender, position, jersey_number, country, image_path)
            VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s)
        """
        db.execute(sql, (
            name,
            age,
            weight,
            height,
            gender,
            position,
            jersey_number,
            country,
            image_path
        ))
        
        logger.info(f"Player {name} added successfully with image: {image_path}")
        return jsonify({"message": "Player added successfully"}), 201
    except Exception as e:
        logger.error(f"Error adding player: {str(e)}")
        return jsonify({"error": str(e)}), 500

@players_bp.route('/api/players/<int:player_id>', methods=['DELETE'])
def delete_player(player_id):
    try:
        # Get player's image path before deleting
        player = db.query("SELECT image_path FROM players WHERE id = %s", (player_id,))
        if player and player[0]['image_path']:
            # Delete the image file
            upload_folder = ensure_upload_folder()
            image_path = os.path.join(upload_folder, player[0]['image_path'])
            logger.info(f"Attempting to delete image: {image_path}")
            if os.path.exists(image_path):
                os.remove(image_path)
                logger.info("Image deleted successfully")
            else:
                logger.warning(f"Image file not found: {image_path}")
        
        # Delete player from database
        db.execute("DELETE FROM players WHERE id = %s", (player_id,))
        logger.info(f"Player {player_id} deleted successfully")
        return jsonify({"message": "Player deleted successfully"}), 200
    except Exception as e:
        logger.error(f"Error deleting player: {str(e)}")
        return jsonify({"error": str(e)}), 500

@players_bp.route('/api/players/<int:player_id>', methods=['PUT'])
def update_player(player_id):
    try:
        # Get form data
        name = request.form.get('name')
        age = request.form.get('age')
        weight = request.form.get('weight')
        height = request.form.get('height')
        gender = request.form.get('gender')
        position = request.form.get('position')
        jersey_number = request.form.get('jerseyNumber')
        country = request.form.get('country')

        # Optionally handle image update
        image_path = None
        if 'image' in request.files and request.files['image']:
            file = request.files['image']
            if file and allowed_file(file.filename):
                filename = secure_filename(file.filename)
                filename = f"{int(time.time())}_{filename}"
                upload_folder = ensure_upload_folder()
                file_path = os.path.join(upload_folder, filename)
                file.save(file_path)
                image_path = filename

        # Build SQL and params
        sql = """
            UPDATE players
            SET name=%s, age=%s, weight=%s, height=%s, gender=%s, position=%s, jersey_number=%s, country=%s{image_sql}
            WHERE id=%s
        """
        params = [name, age, weight, height, gender, position, jersey_number, country]
        image_sql = ""
        if image_path:
            image_sql = ", image_path=%s"
            params.append(image_path)
        sql = sql.format(image_sql=image_sql)
        params.append(player_id)

        db.execute(sql, tuple(params))
        return jsonify({"message": "Player updated successfully"}), 200
    except Exception as e:
        logger.error(f"Error updating player: {str(e)}")
        return jsonify({"error": str(e)}), 500 