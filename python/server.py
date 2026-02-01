import sys
import os
import asyncio
import json

# Monkeypatch asyncio.coroutine for older libs (tenacity/mega.py) on Python 3.14+
if not hasattr(asyncio, 'coroutine'):
    def coroutine(func):
        return func
    asyncio.coroutine = coroutine

import time
import requests
from flask import Flask, jsonify, request
from flask_cors import CORS
import speedtest
import threading

app = Flask(__name__)
CORS(app)  # Enable CORS for Electron frontend

# Global state
download_active = False

@app.route('/health', methods=['GET'])
def health_check():
    return jsonify({"status": "ok", "message": "Nexus Games Python Backend Running"})

@app.route('/api/check_speed', methods=['GET'])
def check_speed():
    """
    Checks internet download speed.
    Returns speed in Mbps.
    """
    try:
        st = speedtest.Speedtest()
        st.get_best_server()
        download_speed = st.download() / 1_000_000  # Convert bits/s to Mbps
        
        return jsonify({
            "status": "success",
            "speed_mbps": round(download_speed, 2), 
            "pass": download_speed > 1.0  # User requirement: > 1Mbps (though usually we want more)
        })
    except Exception as e:
        return jsonify({"status": "error", "message": str(e)}), 500

@app.route('/api/download', methods=['POST'])
def download_game():
    data = request.json
    url = data.get('url')
    install_path = data.get('path')
    name = data.get('name')
    
    # CRITICAL SECURITY: Validate user tier
    user_tier = data.get('userTier', 'Free')
    game_tier = data.get('gameTier', 'Free')
    
    # Tier hierarchy: Free=0, Essential=1, Pro=2, Plus=3
    tier_values = {
        'Free': 0,
        'Essential': 1,
        'Pro': 2,
        'Plus': 3
    }
    
    user_tier_val = tier_values.get(user_tier, 0)
    game_tier_val = tier_values.get(game_tier, 0)
    
    # Block download if user tier is insufficient
    if user_tier_val < game_tier_val:
        return jsonify({
            "error": f"Access Denied: This game requires {game_tier} subscription. Your current plan: {user_tier}",
            "code": "TIER_INSUFFICIENT"
        }), 403
    
    if not url or not install_path:
        return jsonify({"error": "Missing url or path"}), 400

    from downloader import downloader_instance
    result = downloader_instance.start_download(url, install_path, name=name)
    return jsonify(result)


@app.route('/api/download/status', methods=['GET'])
def download_status():
    from downloader import downloader_instance
    return jsonify(downloader_instance.get_status())

@app.route('/api/download/cancel', methods=['POST'])
def cancel_download():
    from downloader import downloader_instance
    return jsonify(downloader_instance.cancel_download())

@app.route('/api/download/pause', methods=['POST'])
def pause_download():
    from downloader import downloader_instance
    return jsonify(downloader_instance.pause_download())

@app.route('/api/download/resume', methods=['POST'])
def resume_download():
    from downloader import downloader_instance
    return jsonify(downloader_instance.resume_download())

# Settings endpoints
@app.route('/api/settings', methods=['GET'])
def get_settings():
    try:
        settings_path = os.path.join(os.path.dirname(__file__), '..', 'settings.json')
        if os.path.exists(settings_path):
            with open(settings_path, 'r') as f:
                settings = json.load(f)
            return jsonify(settings)
        else:
            return jsonify({"error": "Settings file not found"}), 404
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route('/api/settings', methods=['POST'])
def update_settings():
    try:
        data = request.json
        settings_path = os.path.join(os.path.dirname(__file__), '..', 'settings.json')
        with open(settings_path, 'w') as f:
            json.dump(data, f, indent=2)
        return jsonify({"status": "success", "message": "Settings updated"})
    except Exception as e:
        return jsonify({"error": str(e)}), 500

# Download Queue endpoints
@app.route('/api/queue', methods=['GET'])
def get_queue():
    from downloader import downloader_instance
    return jsonify(downloader_instance.get_queue())

@app.route('/api/queue/add', methods=['POST'])
def add_to_queue():
    data = request.json
    from downloader import downloader_instance
    return jsonify(downloader_instance.add_to_queue(data))

@app.route('/api/queue/remove', methods=['POST'])
def remove_from_queue():
    data = request.json
    download_id = data.get('id')
    from downloader import downloader_instance
    return jsonify(downloader_instance.remove_from_queue(download_id))

# --- Update System ---
CURRENT_VERSION = "1.0.0"
GITHUB_OWNER = "ayatom1"
GITHUB_REPO = "nexus-games-launcher"

@app.route('/api/update/check', methods=['GET'])
def check_for_updates():
    try:
        url = f"https://api.github.com/repos/{GITHUB_OWNER}/{GITHUB_REPO}/releases/latest"
        response = requests.get(url, timeout=10)
        response.raise_for_status()
        latest_release = response.json()
        latest_version = latest_release.get('tag_name', '').replace('v', '')
        
        # Simple version comparison
        has_update = latest_version != CURRENT_VERSION
        
        return jsonify({
            "current_version": CURRENT_VERSION,
            "latest_version": latest_version,
            "has_update": has_update,
            "release_notes": latest_release.get('body', ''),
            "download_url": latest_release.get('assets', [{}])[0].get('browser_download_url', '') if latest_release.get('assets') else ''
        })
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route('/api/update/download', methods=['POST'])
def start_update_download():
    data = request.json
    url = data.get('url')
    if not url:
        return jsonify({"error": "No download URL provided"}), 400
        
    from downloader import downloader_instance
    # Trigger a specialized download for the update
    # We save it to a temp location and then tell the frontend it's ready
    temp_path = os.path.join(os.environ.get('TEMP', os.getcwd()), 'nexus_update.exe')
    
    # We use the generic downloader but with a specific ID to track it
    result = downloader_instance.start_download(url, os.path.dirname(temp_path), name="Launcher Update")
    return jsonify(result)

def start_server():
    port = 5000
    print(f"Starting Python Server on port {port}...")
    app.run(host='127.0.0.1', port=port, debug=False)

if __name__ == "__main__":
    start_server()
