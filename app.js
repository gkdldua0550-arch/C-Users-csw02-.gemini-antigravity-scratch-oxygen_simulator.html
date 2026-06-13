// Bio-Reactor Oxygen Dissolution Simulation Logic
// Virtual Science Lab Design System integration.

const canvas = document.getElementById('reactorCanvas');
const ctx = canvas.getContext('2d');

// Simulation State
const state = {
    temperature: 25.0, // °C
    pressure: 1.0,    // atm
    minOxygen: 4.0,   // mg/L
    baseHenry: 1.3,
    
    // Henry's Law calculation parameters
    getHenryConstant() {
        const tempDiff = this.temperature - 25.0;
        return Math.max(0.1, this.baseHenry - (tempDiff * 0.03));
    },
    
    getDissolvedOxygen() {
        const k = this.getHenryConstant();
        return Math.max(0, k * this.pressure * 4.0);
    }
};

// Particles for visual representation
const particles = [];
for (let i = 0; i < 40; i++) {
    particles.push({
        x: Math.random() * 400,
        y: 100 + Math.random() * 200,
        r: 2 + Math.random() * 3,
        speedY: 0.2 + Math.random() * 0.5,
        speedX: (Math.random() - 0.5) * 0.4,
        opacity: 0.2 + Math.random() * 0.6
    });
}

// Set Canvas Dimensions
function resizeCanvas() {
    const rect = canvas.parentNode.getBoundingClientRect();
    canvas.width = rect.width > 0 ? rect.width : 500;
    canvas.height = rect.height > 0 ? rect.height : 380;
}
window.addEventListener('resize', resizeCanvas);
resizeCanvas();

// Animation Loop
function animate() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    const w = canvas.width;
    const h = canvas.height;
    
    // 1. Draw Reactor Tank Background (Glass style)
    const tankX = w * 0.15;
    const tankY = h * 0.15;
    const tankW = w * 0.7;
    const tankH = h * 0.7;
    
    // Outer shadow / outline
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.3)';
    ctx.lineWidth = 4;
    ctx.strokeRect(tankX, tankY, tankW, tankH);
    
    // Liquid level determined by DO concentration color
    const doVal = state.getDissolvedOxygen();
    const isSafe = doVal >= state.minOxygen;
    
    // Draw Liquid Body
    const gradient = ctx.createLinearGradient(tankX, tankY + tankH * 0.3, tankX, tankY + tankH);
    if (isSafe) {
        gradient.addColorStop(0, 'rgba(14, 165, 233, 0.4)'); // Light blue sky
        gradient.addColorStop(1, 'rgba(3, 105, 161, 0.7)');  // Deep blue
    } else {
        gradient.addColorStop(0, 'rgba(239, 68, 68, 0.4)');  // Alert Red
        gradient.addColorStop(1, 'rgba(185, 28, 28, 0.7)');  // Dark red
    }
    
    ctx.fillStyle = gradient;
    ctx.fillRect(tankX + 2, tankY + tankH * 0.2, tankW - 4, tankH - tankH * 0.2 - 2);
    
    // 2. Draw Impeller/Agitator Shaft (Bio-reactor design)
    ctx.fillStyle = '#64748b';
    ctx.fillRect(w * 0.48, tankY - 10, w * 0.04, tankH * 0.85);
    
    // Draw Impeller Blades (Rotating effect)
    const bladeY = tankY + tankH * 0.6;
    const angle = (Date.now() / 150) % (Math.PI * 2);
    ctx.save();
    ctx.translate(w * 0.5, bladeY);
    ctx.rotate(angle);
    ctx.fillStyle = '#475569';
    ctx.fillRect(-w * 0.15, -6, w * 0.3, 12);
    ctx.restore();
    
    // 3. Draw Oxygen Bubbles (Agitated state)
    // Bubble count scales with pressure and DO
    const activeBubbles = Math.min(particles.length, Math.floor(state.pressure * 15 + doVal * 3));
    
    for (let i = 0; i < activeBubbles; i++) {
        const p = particles[i];
        p.y -= p.speedY * (1 + state.pressure * 0.5); // Rise speed scales with agitator
        p.x += p.speedX;
        
        // Wrap around inside liquid
        if (p.y < tankY + tankH * 0.25) {
            p.y = tankY + tankH - 10;
            p.x = tankX + 15 + Math.random() * (tankW - 30);
        }
        if (p.x < tankX + 10 || p.x > tankX + tankW - 10) {
            p.speedX *= -1;
        }
        
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255, 255, 255, ${p.opacity})`;
        ctx.shadowBlur = isSafe ? 6 : 2;
        ctx.shadowColor = '#ffffff';
        ctx.fill();
        ctx.shadowBlur = 0; // reset
    }
    
    // 4. Draw Gas Phase (top of the tank)
    ctx.fillStyle = 'rgba(255, 255, 255, 0.15)';
    ctx.fillRect(tankX + 2, tankY + 2, tankW - 4, tankH * 0.2 - 2);
    
    // Oxygen Gas density indicator in gas phase
    const gasDensity = Math.min(0.9, state.pressure / 3.0);
    ctx.fillStyle = `rgba(14, 165, 233, ${gasDensity * 0.35})`;
    ctx.fillRect(tankX + 2, tankY + 2, tankW - 4, tankH * 0.2 - 2);
    
    requestAnimationFrame(animate);
}

// Update UI and trigger diagnosis
function updateSimulation() {
    const k = state.getHenryConstant();
    const doVal = state.getDissolvedOxygen();
    const isSafe = doVal >= state.minOxygen;
    
    // Update Indicators
    document.getElementById('temp-val').textContent = state.temperature.toFixed(1) + ' °C';
    document.getElementById('press-val').textContent = state.pressure.toFixed(2) + ' atm';
    document.getElementById('henry-display').textContent = k.toFixed(3);
    document.getElementById('do-display').textContent = doVal.toFixed(2) + ' mg/L';
    
    const statusCard = document.getElementById('status-card');
    const statusTitle = document.getElementById('status-title');
    const statusDesc = document.getElementById('status-desc');
    const statusTag = document.getElementById('visual-status-tag');
    
    if (isSafe) {
        statusCard.className = "p-4 rounded-[8px] border mb-5 flex flex-col gap-1 transition-all duration-200 bg-[#d9f2ea] border-[#10a37f] text-[#1a7f64]";
        statusTitle.textContent = "안전 공정 범위";
        statusDesc.textContent = "현재 산소 용해도가 충분하여 배양액 내 미생물 생장에 최적인 상태입니다.";
        statusTag.textContent = "안전 범위";
        statusTag.className = "text-[13px] font-medium text-[#10a37f]";
    } else {
        statusCard.className = "p-4 rounded-[8px] border mb-5 flex flex-col gap-1 transition-all duration-200 bg-[#fdf0d5] border-[#f5a623] text-[#b8770f]";
        statusTitle.textContent = "용소 고갈 주의 단계";
        statusDesc.textContent = "산소 농도가 최소치(4.0mg/L) 이하입니다. 미생물 생장 저해 가능성이 높습니다.";
        statusTag.textContent = "임계 상태";
        statusTag.className = "text-[13px] font-medium text-[#f5a623]";
    }
    
    // AI Suggestions Calculations
    // Method 1: Required Pressure
    const requiredPressure = state.minOxygen / (k * 4.0);
    const pressSuggestText = document.getElementById('suggest-press-text');
    if (requiredPressure > 3.0) {
        pressSuggestText.textContent = `현재 온도 유지 시 압력 제어만으로 충족 불가능 (요구 압력 ${requiredPressure.toFixed(2)} atm).`;
    } else {
        pressSuggestText.textContent = `압력을 최소 ${Math.max(0.2, requiredPressure).toFixed(2)} atm 이상으로 증압 제어 권장 (헨리의 법칙).`;
    }
    
    // Method 2: Required Temperature
    const tempSuggestText = document.getElementById('suggest-temp-text');
    const targetK = state.minOxygen / (state.pressure * 4.0);
    const suggestedTemp = 25.0 - (targetK - state.baseHenry) / -0.03;
    
    if (suggestedTemp >= 10.0 && suggestedTemp <= 50.0) {
        tempSuggestText.textContent = `현재 압력 유지 시 배양액 온도를 ${suggestedTemp.toFixed(1)}°C 이하로 냉각 제어 권장.`;
    } else if (suggestedTemp < 10.0) {
        tempSuggestText.textContent = `온도 제어만으로 해결 불가능 (요구 온도 10°C 미만). 복합 제어가 권장됩니다.`;
    } else {
        tempSuggestText.textContent = `압력이 충분하므로 온도를 최대 ${Math.min(50, suggestedTemp).toFixed(1)}°C 범위까지 조율 가능.`;
    }
}

// Event Listeners
document.getElementById('temp-slider').addEventListener('input', (e) => {
    state.temperature = parseFloat(e.target.value);
    updateSimulation();
});

document.getElementById('press-slider').addEventListener('input', (e) => {
    state.pressure = parseFloat(e.target.value);
    updateSimulation();
});

// Init
setTimeout(() => {
    resizeCanvas();
    updateSimulation();
    animate();
}, 100);
