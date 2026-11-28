// WICK Demo Scenes - Clean, Professional Motion Graphics
// Uses HTML5 Canvas for high-quality rendering

const W = 1920, H = 1080;

function drawScene(ctx, t, scene) {
  ctx.fillStyle = '#000000';
  ctx.fillRect(0, 0, W, H);
  
  if (scene === 'hook') {
    // A stop-loss is not proof you exited
    ctx.fillStyle = '#ff003c';
    ctx.font = '80px "Courier New", monospace';
    ctx.textAlign = 'center';
    ctx.fillText('A STOP-LOSS', W/2, H/2);
    
    ctx.fillStyle = '#ffffff';
    ctx.font = '48px "Courier New", monospace';
    ctx.fillText('IS NOT PROOF YOU EXITED', W/2, H/2 + 80);
    
    // Wick/crosshairs motif
    ctx.strokeStyle = '#ff003c';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(W/2 - 100, H/2 - 50);
    ctx.lineTo(W/2 + 100, H/2 + 50);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(W/2 - 100, H/2 + 50);
    ctx.lineTo(W/2 + 100, H/2 - 50);
    ctx.stroke();
    
  } else if (scene === 'problem') {
    // Problem: Stop limits can trigger and never fill
    ctx.fillStyle = '#ffffff';
    ctx.font = '72px "Courier New", monospace';
    ctx.fillText('THE PROBLEM', W/2, 150);
    
    // Stats
    ctx.fillStyle = '#ff003c';
    ctx.font = '120px "Courier New", monospace';
    ctx.fillText('526', W/3, H/2);
    
    ctx.fillStyle = '#00e5ff';  
    ctx.font = '48px "Courier New", monospace';
    ctx.fillText('ORDERS ANALYZED', W/3, H/2 + 80);
    
    ctx.fillStyle = '#ff003c';
    ctx.font = '120px "Courier New", monospace';
    ctx.fillText('13%', 2*W/3, H/2);
    
    ctx.fillStyle = '#ffffff';
    ctx.font = '48px "Courier New", monospace';
    ctx.fillText('FILLED < 1 SECOND', 2*W/3, H/2 + 80);
    
    // Warning triangle
    ctx.fillStyle = '#ff003c';
    ctx.beginPath();
    ctx.moveTo(W/2, H*0.8);
    ctx.lineTo(W/2 - 60, H*0.7);
    ctx.lineTo(W/2 + 60, H*0.7);
    ctx.closePath();
    ctx.fill();
    
  } else if (scene === 'intro') {
    // WICK introduction
    ctx.fillStyle = '#ffffff';
    ctx.font = '120px "Courier New", monospace';
    ctx.fillText('WICK', W/2, H/2 - 60);
    
    ctx.fillStyle = '#ff003c';
    ctx.font = '48px "Courier New", monospace';
    ctx.fillText('EXIT INTEGRITY FOR HYPERLIQUID', W/2, H/2 + 40);
    
    // G2 display representation
    ctx.strokeStyle = '#888888';
    ctx.lineWidth = 2;
    ctx.strokeRect(W/4 - 100, H*0.65, 200, 100);
    
  } else if (scene === 'app') {
    // App footage overlay
    // Show the G2 screen with real data
    ctx.fillStyle = '#000000';
    ctx.fillRect(W/4 - 150, H/2 - 150, 400, 300);
    
    // G2 screen border
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 4;
    ctx.strokeRect(W/4 - 150, H/2 - 150, 400, 300);
    
    // Content inside G2 screen
    ctx.fillStyle = '#ffffff';
    ctx.font = '24px "Courier New", monospace';
    ctx.textAlign = 'left';
    
    ctx.fillText('WICK · HYPERLIQUID TESTNET', W/4 - 140, H/2 - 120);
    ctx.fillText('---', W/4 - 140, H/2 - 90);
    ctx.fillText('STATE: TRIGGERED_NOT_FILLED', W/4 - 140, H/2 - 60);
    ctx.fillText('COIN: ETH', W/4 - 140, H/2 - 35);
    ctx.fillText('POSITION: 2.00 ETH', W/4 - 140, H/2 - 10);
    ctx.fillText('ENTRY: 3600', W/4 - 140, H/2 + 15);
    ctx.fillText('COVERED: 0.00 ETH', W/4 - 140, H/2 + 40);
    ctx.fillText('EXPOSURE: 2.00 ETH', W/4 - 140, H/2 + 65);
    
    // Preview
    ctx.fillStyle = '#ff003c';
    ctx.font = '28px "Courier New", monospace';
    ctx.fillText('PREVIEW: CLOSE @ 2998.50', W/4 - 140, H/2 + 110);
    
    // Buttons
    ctx.fillStyle = '#ff003c';
    ctx.fillRect(W/4 - 140, H/2 + 150, 180, 50);
    ctx.fillStyle = '#ffffff';
    ctx.font = '24px "Courier New", monospace';
    ctx.fillText('CLOSE AT MARKET', W/4 - 130, H/2 + 180);
    
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(W/4 + 80, H/2 + 150, 140, 50);
    ctx.fillStyle = '#000000';
    ctx.fillText('KEEP LIMIT', W/4 + 100, H/2 + 180);
    
  } else if (scene === 'verification') {
    // FLAT VERIFIED
    ctx.fillStyle = '#00e5ff';
    ctx.font = '100px "Courier New", monospace';
    ctx.textAlign = 'center';
    ctx.fillText('FLAT VERIFIED', W/2, H/2);
    
    ctx.fillStyle = '#ffffff';
    ctx.font = '36px "Courier New", monospace';
    ctx.fillText('Position closed on exchange', W/2, H/2 + 70);
    
    // Checkmark
    ctx.strokeStyle = '#000000';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(W/2 - 50, H/2 + 20);
    ctx.lineTo(W/2 - 20, H/2 + 50);
    ctx.lineTo(W/2 + 40, H/2 - 20);
    ctx.stroke();
    
  } else if (scene === 'close') {
    // Close message
    ctx.fillStyle = '#ffffff';
    ctx.font = '96px "Courier New", monospace';
    ctx.textAlign = 'center';
    ctx.fillText('WICK', W/2, H/2 - 40);
    
    ctx.fillStyle = '#ff003c';
    ctx.font = '48px "Courier New", monospace';
    ctx.fillText('A STOP-LOSS IS NOT PROOF YOU EXITED', W/2, H/2 + 30);
    
    ctx.fillStyle = '#00e5ff';
    ctx.font = '64px "Courier New", monospace';
    ctx.fillText('WICK PROVES IT', W/2, H/2 + 100);
  }
}

module.exports = { drawScene, W, H };