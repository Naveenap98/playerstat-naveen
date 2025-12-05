from flask import Blueprint, request, jsonify, send_from_directory
import subprocess
import os
import yaml

report_bp = Blueprint('report', __name__, url_prefix='/api')

REPORTS_DIR = '/home/acufore22/ASW/Processing/reports'
PYTHON_EXEC = '/home/acufore22/ASW/Processing/venvML/bin/python'
SCRIPT_PATH = '/home/acufore22/ASW/Processing/Automated_analysis.py'

@report_bp.route('/generate-report', methods=['POST'])
def generate_report():
    try:
        data = request.get_json()
        selected_date = data.get('date')
        if not selected_date:
            return jsonify({'error': 'Date is required'}), 400
        # Format paths
        data_folder = f"/home/acufore22/ASW/data/data_{selected_date}"
        report_name = f"Analysis_Report_{selected_date}.pdf"
        report_path = os.path.join(REPORTS_DIR, report_name)
        config_path = '/home/acufore22/ASW/Processing/config.yaml'
        # 1. Check if data folder exists
        if not os.path.exists(data_folder):
            return jsonify({'error': f'Data not available for {selected_date}'}), 404
        # 2. Check if report already exists
        if os.path.exists(report_path):
            return jsonify({'filename': report_name})
        # 3. Update config.yaml
        with open(config_path, 'r') as f:
            config = yaml.safe_load(f)
        config['input_folder'] = data_folder
        with open(config_path, 'w') as f:
            yaml.safe_dump(config, f)
        # 4. Run the Python script with sudo
        result = subprocess.run(['sudo', PYTHON_EXEC, SCRIPT_PATH], capture_output=True, text=True)
        if result.returncode != 0:
            return jsonify({'error': 'Script failed', 'details': result.stderr}), 500
        # 5. Check if report was generated
        if not os.path.exists(report_path):
            return jsonify({'error': 'No report generated'}), 500
        return jsonify({'filename': report_name})
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@report_bp.route('/download-report')
def download_report():
    filename = request.args.get('filename')
    if not filename:
        return "Filename required", 400
    return send_from_directory(REPORTS_DIR, filename, as_attachment=True) 