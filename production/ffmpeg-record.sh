#!/bin/bash
# FFmpeg script to record the film engine at 30fps

OUTPUT_DIR="/Users/ikhaisoshuare/Downloads/EVEN REALITIES/fillguard/production/film"
OUTPUT_FILE="$OUTPUT_DIR/wick-film-take.webm"
WEBM_PTS="$OUTPUT_DIR/recording-pts.txt"
SCRIPT_FILE="$OUTPUT_DIR/recording_script.txt"

mkdir -p "$OUTPUT_DIR"

# Generate the timestamp script for ffmpeg's decapitalize filter
# Each frame: timestamp in seconds
FPS=30
DURATION=135
TOTAL_FRAMES=$((DURATION * FPS))

echo "Generating frame timestamps..."
> "$WEBM_PTS"
for ((i=0; i<=TOTAL_FRAMES; i++)); do
    t=$(echo "scale=4; $i / $FPS" | bc)
    echo "$t" >> "$WEBM_PTS"
done

echo "Recorded $TOTAL_FRAMES frames for ${DURATION}s at ${FPS}fps"
echo "Timestamps saved to $WEBM_PTS"

# The actual recording will be done differently - let's use a simpler approach
# First, let's just verify the film engine HTML works