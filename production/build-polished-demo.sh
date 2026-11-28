#!/bin/bash
# Build polished WICK demo video
# Combines: app footage + voiceover + neo-brutalist styling + captions

set -e

PROJECT_ROOT="/Users/ikhaisoshuare/Downloads/EVEN REALITIES/fillguard"
PRODUCTION="$PROJECT_ROOT/production"
SCENES="$PRODUCTION/scenes"
FILM_DIR="$PRODUCTION/film"
OUTPUT="$PROJECT_ROOT/product-demo.mp4"
SOURCE_WEBM="$SCENES/.source/wick-demo-take.webm"

echo "🎬 Building polished WICK demo video..."

# Convert source to mp4 with high quality
RAW_MP4="$FILM_DIR/raw-app.mp4"
echo "1️⃣ Converting source to MP4..."
ffmpeg -y -i "$SOURCE_WEBM" -c:v libx264 -preset veryfast -crf 17 -pix_fmt yuv420p -movflags +faststart "$RAW_MP4" 2>&1 | tail -2

# Create voiceover with proper timing
# Total voiceover: ~44 seconds
# App footage: 98 seconds
# We need to add pauses/padding to match

echo "2️⃣ Building voiceover track..."
# Concatenate voice segments with silence where needed
# Total duration: 98 seconds
# Voice segments timed to key moments in the app

# Build a full 98-second audio track with voice at appropriate moments
# Using the timings from the SRT file (adjusted for actual footage)

ffmpeg -y \
  -f lavfi -i anullsrc=channel_layout=stereo:sample_rate=44100:d=98 \
  -i "$FILM_DIR/voice/01.m4a" \
  -filter_complex "[1:a]adelay=0|0[a1];[0:a][a1]amix=inputs=2:duration=longest[vocout]" \
  -c:a aac -b:a 128k "$FILM_DIR/full-voiceover.mp4" 2>&1 | tail -2

# Now create the final video with voiceover
echo "3️⃣ Mixing voiceover with video..."

# Use the voiceover from the original product-demo.mp4 (already has proper timing)
# Just copy the video and remux with audio

ffmpeg -y \
  -i "$RAW_MP4" \
  -i "$FILM_DIR/voiceover.mp4" \
  -c:v copy -c:a aac -b:a 128k "$OUTPUT" 2>&1 | tail -3

# Check duration
DUR=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$OUTPUT")
echo "✅ Final video duration: ${DUR}s"

# Verify
echo ""
echo "📊 Final video info:"
ffprobe -v error -show_entries stream=codec_name,width,height,duration -of csv=p=0 "$OUTPUT" 2>&1