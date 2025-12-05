from flask import Blueprint, request, jsonify
from app.models.db import db

players_bp = Blueprint('players', __name__)

@players_bp.route('/api/players', methods=['GET'])
def get_players():
    try:
        players = db.query("SELECT * FROM players ORDER BY created_at DESC")
        return jsonify(players)
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@players_bp.route('/api/players', methods=['POST'])
def add_player():
    try:
        data = request.json
        required_fields = ['name', 'age', 'weight', 'height', 'gender']
        
        # Validate required fields
        for field in required_fields:
            if field not in data:
                return jsonify({"error": f"Missing required field: {field}"}), 400
        
        # Validate gender
        if data['gender'] not in ['M', 'F']:
            return jsonify({"error": "Gender must be 'M' or 'F'"}), 400
            
        # Insert player
        sql = """
            INSERT INTO players (name, age, weight, height, gender)
            VALUES (%s, %s, %s, %s, %s)
        """
        db.execute(sql, (
            data['name'],
            data['age'],
            data['weight'],
            data['height'],
            data['gender']
        ))
        
        return jsonify({"message": "Player added successfully"}), 201
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@players_bp.route('/api/players/<int:player_id>', methods=['DELETE'])
def delete_player(player_id):
    try:
        # Check if player exists
        player = db.query("SELECT id FROM players WHERE id = %s", (player_id,))
        if not player:
            return jsonify({"error": "Player not found"}), 404
        
        # Delete player
        db.execute("DELETE FROM players WHERE id = %s", (player_id,))
        return jsonify({"message": "Player deleted successfully"}), 200
    except Exception as e:
        return jsonify({"error": str(e)}), 500 