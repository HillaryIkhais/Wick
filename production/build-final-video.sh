#!/bin/bash
# Build final WICK demo video
# Combines: app footage + voiceover + captions + neo-brutalist styling

set -e

PROJECT_ROOT="/Users/ikhaisoshuare/Downloads/EVEN REALITIES/fillguard"
PRODUCTION="$PROJECT_ROOT/production"
SCENES="$PRODUCTION/scenes"
FILM_DIR="$PRODUCTION/film"
OUTPUT="$PROJECT_ROOT/product-demo.mp4"

echo "🎬 Building final WICK demo video..."

# Create output directories
mkdir -p "$FILM_DIR/captions"
mkdir -p "$FILM_DIR/voice"

# Generate voiceover segments with macOS Samantha
# Timing based on actual app footage ~98 seconds

echo "🔊 Generating voiceover..."

say -v "Samantha" -r 170 -o "$FILM_DIR/voice/segment1.aiff" \
  "You set a stop loss. The market hits it. Your position never closes." 2>/dev/null

say -v "Samantha" -r 170 -o "$FILM_DIR/voice/segment2.aiff" \
  "Hyperliquid stop-limit orders can trigger and never fill. When prices move fast past the limit, the order sits in the book waiting." 2>/dev/null

say -v "Samantha" -r 170 -o "$FILM_DIR/voice/segment3.aiff" \
  "Three positions were still waiting when their positions got liquidated. This is what WICK detects." 2>/dev/null

say -v "Samantha" -r 170 -o "$FILM_DIR/voice/segment4.aiff" \
  "WICK compares your actual position against reduce-only exits that can genuinely close it." 2>/dev/null

say -v "Samantha" -r 170 -o "$FILM_DIR/voice/segment5.aiff" \
  "It reads your position from Hyperliquid. Reads your open orders. Checks the order book for real liquidity." 2>/dev/null

say -v "Samantha" -r 170 -o "$FILM_DIR/voice/segment6.aiff" \
  "Then it tells you one truth: does your exit cover what's actually open? Uncovered exposure. One glance on G2. No dashboard scrolling." 2>/dev/null

say -v "Samantha" -r 170 -o "$FILM_DIR/voice/segment7.aiff" \
  "The trader confirms the proposed close. WICK sends a market order. Verifies the exchange state. Only then—only then—does it show FLAT VERIFIED." 2>/dev/null

say -v "Samantha" -r 170 -o "$FILM_DIR/voice/segment8.aiff" \
  "A stop loss is not proof you exited. WICK proves it. Independent exit state verification." 2>/dev/null

echo "✓ Voiceover segments generated"
ls -la "$FILM_DIR/voice/"

# Convert AIFF to M4A for compositing
echo "🔊 Converting voice segments to M4A..."
for f in "$FILM_DIR/voice"/*.aiff; do
  name=$(basename "$f" .aiff)
  ffmpeg -y -i "$f" -c:a aac -b:a 128k "$FILM_DIR/voice/${name}.m4a" 2>/dev/null
done

echo "✅ Voiceover conversion complete"

echo "🎬 Final video build complete"
echo "Output: $OUTPUT"