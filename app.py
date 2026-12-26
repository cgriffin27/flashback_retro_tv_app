import json
import time
from datetime import datetime
from flask import Flask, render_template, jsonify

app = Flask(__name__)

def load_channels():
    with open("channels.json", "r") as file:
        return json.load(file)

def get_current_broadcast(playlist):
    # Add up the total length of all videos in this channel's playlist
    total_duration = sum(video["duration"] for video in playlist)
    if total_duration == 0:
        return None

    current_time = int(time.time())
    position_in_loop = current_time % total_duration

    elapsed = 0
    for index, video in enumerate(playlist):
        if elapsed + video["duration"] > position_in_loop:
            offset_seconds = position_in_loop - elapsed
            next_video = playlist[(index + 1) % len(playlist)]

            # Build the next 3 upcoming shows with their exact start times
            upcoming = []
            next_start = current_time + (video["duration"] - offset_seconds)
            for step in range(1, 4):
                upcoming_video = playlist[(index + step) % len(playlist)]
                dt = datetime.fromtimestamp(next_start)
                hour = dt.hour % 12 or 12
                ampm = "P" if dt.hour >= 12 else "A"
                start_label = f"{hour}:{dt.minute:02d}{ampm}"
                upcoming.append({
                    "title": upcoming_video["title"],
                    "start_time": start_label
                })
                next_start += upcoming_video["duration"]

            return {
                "title": video["title"],
                "url": video["url"],
                "offset": offset_seconds,
                "duration": video["duration"],
                "up_next": next_video["title"],
                "upcoming": upcoming
            }
        elapsed += video["duration"]

@app.route("/")
def index():
    return render_template("index.html")

@app.route("/api/guide")
def api_guide():
    channels = load_channels()
    live_guide = []
    for channel in channels:
        now_playing = get_current_broadcast(channel["playlist"])
        live_guide.append({
            "number": channel["number"],
            "name": channel["name"],
            "description": channel["description"],
            "now_playing": now_playing
        })
    return jsonify(live_guide)

if __name__ == "__main__":
    app.run(host="0.0.0.0", port=5000, debug=True)
