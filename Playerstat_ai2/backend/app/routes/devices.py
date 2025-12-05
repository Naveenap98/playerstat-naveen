from flask import Blueprint, request, jsonify
from app.models.db import db

devices_bp = Blueprint('devices', __name__)

@devices_bp.route('/api/devices', methods=['GET'])
def get_devices():
    try:
        devices = db.query("""
            SELECT d.*, p.name as player_name 
            FROM devices d 
            LEFT JOIN players p ON d.assigned_to = p.id 
            ORDER BY d.created_at DESC
        """)
        return jsonify(devices)
    except Exception as e:
        print(f"Error fetching devices: {str(e)}")
        return jsonify({'error': 'Failed to fetch devices'}), 500

@devices_bp.route('/api/devices', methods=['POST'])
def add_device():
    try:
        data = request.get_json()
        device_id = data.get('device_id')

        if not device_id:
            return jsonify({'error': 'Device ID is required'}), 400

        if not device_id.isdigit() or len(device_id) != 3:
            return jsonify({'error': 'Device ID must be a 3-digit number'}), 400

        # Check if device ID already exists
        existing = db.query("SELECT id FROM devices WHERE device_id = %s", (device_id,))
        if existing:
            return jsonify({'error': 'Device ID already exists'}), 400

        # Insert new device
        db.execute(
            "INSERT INTO devices (device_id) VALUES (%s)",
            (device_id,)
        )
        return jsonify({'message': 'Device added successfully'}), 201
    except Exception as e:
        print(f"Error adding device: {str(e)}")
        return jsonify({'error': 'Failed to add device'}), 500

@devices_bp.route('/api/devices/<int:device_id>/assign', methods=['PUT'])
def assign_device(device_id):
    try:
        data = request.get_json()
        player_id = data.get('player_id')

        if not player_id:
            return jsonify({'error': 'Player ID is required'}), 400

        # Check if device exists
        device = db.query("SELECT * FROM devices WHERE id = %s", (device_id,))
        if not device:
            return jsonify({'error': 'Device not found'}), 404

        # Check if player exists
        player = db.query("SELECT * FROM players WHERE id = %s", (player_id,))
        if not player:
            return jsonify({'error': 'Player not found'}), 404

        # Check if player already has a device
        existing_assignment = db.query(
            "SELECT d.device_id, p.name FROM devices d JOIN players p ON d.assigned_to = p.id WHERE d.assigned_to = %s AND d.id != %s",
            (player_id, device_id)
        )
        if existing_assignment:
            return jsonify({
                'error': f"Player is already assigned to device {existing_assignment[0]['device_id']}"
            }), 400

        # Update device assignment
        db.execute(
            "UPDATE devices SET assigned_to = %s WHERE id = %s",
            (player_id, device_id)
        )

        # Update player's device_id
        device_info = db.query("SELECT device_id FROM devices WHERE id = %s", (device_id,))
        if device_info:
            db.execute(
                "UPDATE players SET device_id = %s WHERE id = %s",
                (device_info[0]['device_id'], player_id)
            )

        return jsonify({'message': 'Device assigned successfully'})
    except Exception as e:
        print(f"Error assigning device: {str(e)}")
        return jsonify({'error': 'Failed to assign device'}), 500

@devices_bp.route('/api/devices/<int:device_id>/unassign', methods=['PUT'])
def unassign_device(device_id):
    try:
        # Check if device exists and is assigned
        device = db.query(
            "SELECT * FROM devices WHERE id = %s AND assigned_to IS NOT NULL",
            (device_id,)
        )
        if not device:
            return jsonify({'error': 'Device not found or not assigned'}), 404

        # Get the player ID before unassigning
        player_id = device[0]['assigned_to']

        # Update device
        db.execute(
            "UPDATE devices SET assigned_to = NULL WHERE id = %s",
            (device_id,)
        )

        # Update player
        db.execute(
            "UPDATE players SET device_id = NULL WHERE id = %s",
            (player_id,)
        )

        return jsonify({'message': 'Device unassigned successfully'})
    except Exception as e:
        print(f"Error unassigning device: {str(e)}")
        return jsonify({'error': 'Failed to unassign device'}), 500

@devices_bp.route('/api/devices/<int:device_id>', methods=['DELETE'])
def delete_device(device_id):
    try:
        # Check if device exists
        device = db.query("SELECT * FROM devices WHERE id = %s", (device_id,))
        if not device:
            return jsonify({'error': 'Device not found'}), 404

        # Delete the device
        db.execute("DELETE FROM devices WHERE id = %s", (device_id,))
        
        return jsonify({'message': 'Device deleted successfully'})
    except Exception as e:
        print(f"Error deleting device: {str(e)}")
        return jsonify({'error': 'Failed to delete device'}), 500 