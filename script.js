// ==============================================
// Constants & Configuration
// ==============================================

const CRYSTAL_PATTERNS = {
    needles: {
        name: '針状',
        tempRange: [-5, -3],
        branchAngle: 15,
        growthRate: 0.9,
        branchProbability: 0.3,
        thickness: 2
    },
    plates: {
        name: '板状',
        tempRange: [-3, -1],
        branchAngle: 30,
        growthRate: 0.7,
        branchProbability: 0.5,
        thickness: 4
    },
    dendrites: {
        name: '樹枝状',
        tempRange: [-18, -12],
        branchAngle: 45,
        growthRate: 0.6,
        branchProbability: 0.8,
        thickness: 3
    },
    columns: {
        name: '柱状',
        tempRange: [-10, -6],
        branchAngle: 10,
        growthRate: 0.85,
        branchProbability: 0.2,
        thickness: 5
    },
    sectored: {
        name: '角柱',
        tempRange: [-40, -19],
        branchAngle: 35,
        growthRate: 0.65,
        branchProbability: 0.6,
        thickness: 4
    }
};

// ==============================================
// SnowflakeSimulator Class
// ==============================================

class SnowflakeSimulator {
    constructor(canvas, particleCanvas) {
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d');
        this.particleCanvas = particleCanvas;
        this.particleCtx = particleCanvas.getContext('2d');

        // State
        this.temperature = -15;
        this.humidity = 50; // 0-100
        this.growthStage = 0;
        this.maxStage = 100;
        this.isPlaying = false;
        this.speed = 1.0;
        this.showParticles = true;
        this.animationId = null;

        // Current crystal properties
        this.crystalType = this.getCrystalType(this.temperature);
        this.centerX = this.canvas.width / 2;
        this.centerY = this.canvas.height / 2;

        // Particles
        this.particles = [];
        this.initParticles();

        // Random seed for variation
        this.randomSeed = Math.random();

        this.draw();
    }

    // Determine crystal type based on temperature
    getCrystalType(temp) {
        for (const [key, pattern] of Object.entries(CRYSTAL_PATTERNS)) {
            const [min, max] = pattern.tempRange;
            if (temp >= min && temp <= max) {
                return key;
            }
        }
        return 'dendrites'; // Default
    }

    // Start animation
    play() {
        if (this.isPlaying) return;
        this.isPlaying = true;
        this.animate();
    }

    // Pause animation
    pause() {
        this.isPlaying = false;
        if (this.animationId) {
            cancelAnimationFrame(this.animationId);
            this.animationId = null;
        }
    }

    // Reset to initial state
    reset() {
        this.pause();
        this.growthStage = 0;
        this.randomSeed = Math.random();
        this.draw();
    }

    // Set temperature
    setTemperature(temp) {
        this.temperature = temp;
        this.crystalType = this.getCrystalType(temp);
        this.reset();
    }

    // Set humidity
    setHumidity(humidity) {
        this.humidity = humidity;
        this.reset();
    }

    // Set speed
    setSpeed(speed) {
        this.speed = speed;
    }

    // Toggle particles
    toggleParticles(show) {
        this.showParticles = show;
        if (!show) {
            this.particleCtx.clearRect(0, 0, this.particleCanvas.width, this.particleCanvas.height);
        }
    }

    // Animation loop
    animate() {
        if (!this.isPlaying) return;

        this.growthStage += this.speed * 0.5;

        if (this.growthStage >= this.maxStage) {
            this.growthStage = this.maxStage;
            this.pause();
        }

        this.draw();

        if (this.showParticles) {
            this.drawParticles();
        }

        this.animationId = requestAnimationFrame(() => this.animate());
    }

    // Main draw function
    draw() {
        // Clear canvas
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);

        // Get current pattern
        const pattern = CRYSTAL_PATTERNS[this.crystalType];
        const progress = this.growthStage / this.maxStage;

        // Calculate max depth based on progress
        const maxDepth = Math.floor(progress * 6);

        // Calculate initial length based on canvas size
        const baseLength = Math.min(this.canvas.width, this.canvas.height) / 8;

        // Draw central hexagon
        this.drawCenterHexagon(pattern);

        // Draw 6 main branches (hexagonal symmetry)
        for (let i = 0; i < 6; i++) {
            const angle = (Math.PI / 3) * i; // 60 degrees apart
            this.drawBranch(
                this.centerX,
                this.centerY,
                angle,
                baseLength * progress,
                maxDepth,
                pattern,
                1.0
            );
        }
    }

    // Draw central hexagon
    drawCenterHexagon(pattern) {
        const size = 10 + (this.growthStage / this.maxStage) * 5;

        this.ctx.save();
        this.ctx.translate(this.centerX, this.centerY);
        this.ctx.beginPath();

        for (let i = 0; i < 6; i++) {
            const angle = (Math.PI / 3) * i;
            const x = Math.cos(angle) * size;
            const y = Math.sin(angle) * size;

            if (i === 0) {
                this.ctx.moveTo(x, y);
            } else {
                this.ctx.lineTo(x, y);
            }
        }

        this.ctx.closePath();

        // Gradient fill
        const gradient = this.ctx.createRadialGradient(0, 0, 0, 0, 0, size);
        gradient.addColorStop(0, 'rgba(255, 255, 255, 1)');
        gradient.addColorStop(1, 'rgba(219, 234, 254, 0.8)');

        this.ctx.fillStyle = gradient;
        this.ctx.fill();

        this.ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
        this.ctx.lineWidth = 2;
        this.ctx.stroke();

        // Glow effect
        this.ctx.shadowBlur = 10;
        this.ctx.shadowColor = 'rgba(219, 234, 254, 0.8)';
        this.ctx.stroke();

        this.ctx.restore();
    }

    // Recursive branch drawing
    drawBranch(x, y, angle, length, depth, pattern, opacity) {
        if (depth <= 0 || length < 2) return;

        // Calculate end point
        const endX = x + Math.cos(angle) * length;
        const endY = y + Math.sin(angle) * length;

        // Draw main branch
        this.ctx.save();

        // Thickness based on humidity
        const humidityFactor = this.humidity / 100;
        const thickness = pattern.thickness * (0.5 + humidityFactor * 0.5) * (depth / 6);

        this.ctx.beginPath();
        this.ctx.moveTo(x, y);
        this.ctx.lineTo(endX, endY);

        // Gradient stroke
        const gradient = this.ctx.createLinearGradient(x, y, endX, endY);
        gradient.addColorStop(0, `rgba(255, 255, 255, ${opacity})`);
        gradient.addColorStop(1, `rgba(219, 234, 254, ${opacity * 0.8})`);

        this.ctx.strokeStyle = gradient;
        this.ctx.lineWidth = thickness;
        this.ctx.lineCap = 'round';
        this.ctx.stroke();

        // Glow effect
        this.ctx.shadowBlur = 5;
        this.ctx.shadowColor = 'rgba(219, 234, 254, 0.6)';
        this.ctx.stroke();

        this.ctx.restore();

        // Determine if branch should split
        const branchAngleRad = (pattern.branchAngle * Math.PI) / 180;
        const shouldBranch = this.shouldBranch(pattern.branchProbability, depth);

        if (shouldBranch) {
            // Left branch
            this.drawBranch(
                endX,
                endY,
                angle - branchAngleRad,
                length * pattern.growthRate * 0.7,
                depth - 1,
                pattern,
                opacity * 0.9
            );

            // Right branch
            this.drawBranch(
                endX,
                endY,
                angle + branchAngleRad,
                length * pattern.growthRate * 0.7,
                depth - 1,
                pattern,
                opacity * 0.9
            );
        }

        // Continue main branch
        this.drawBranch(
            endX,
            endY,
            angle,
            length * pattern.growthRate,
            depth - 1,
            pattern,
            opacity * 0.95
        );
    }

    // Determine if branch should split
    shouldBranch(probability, depth) {
        // Use pseudo-random based on depth and seed for consistency
        const random = Math.sin(depth * 12.9898 + this.randomSeed * 78.233) * 43758.5453;
        return (random - Math.floor(random)) < probability;
    }

    // Initialize particles
    initParticles() {
        this.particles = [];
        const particleCount = 50;

        for (let i = 0; i < particleCount; i++) {
            this.particles.push({
                x: Math.random() * this.particleCanvas.width,
                y: Math.random() * this.particleCanvas.height,
                size: Math.random() * 3 + 1,
                speedY: Math.random() * 1 + 0.5,
                speedX: Math.random() * 0.5 - 0.25,
                opacity: Math.random() * 0.5 + 0.3
            });
        }
    }

    // Draw falling snow particles
    drawParticles() {
        this.particleCtx.clearRect(0, 0, this.particleCanvas.width, this.particleCanvas.height);

        for (const particle of this.particles) {
            // Update position
            particle.y += particle.speedY;
            particle.x += particle.speedX;

            // Reset if out of bounds
            if (particle.y > this.particleCanvas.height) {
                particle.y = -10;
                particle.x = Math.random() * this.particleCanvas.width;
            }

            if (particle.x < 0 || particle.x > this.particleCanvas.width) {
                particle.x = Math.random() * this.particleCanvas.width;
            }

            // Draw particle
            this.particleCtx.save();
            this.particleCtx.globalAlpha = particle.opacity;
            this.particleCtx.fillStyle = '#ffffff';
            this.particleCtx.beginPath();
            this.particleCtx.arc(particle.x, particle.y, particle.size, 0, Math.PI * 2);
            this.particleCtx.fill();
            this.particleCtx.restore();
        }
    }

    // Take snapshot
    takeSnapshot() {
        const link = document.createElement('a');
        link.download = `snowflake-${Date.now()}.png`;
        link.href = this.canvas.toDataURL('image/png');
        link.click();

        // Flash effect
        const flash = document.createElement('div');
        flash.className = 'flash-effect';
        document.body.appendChild(flash);
        setTimeout(() => flash.remove(), 300);
    }
}

// ==============================================
// Nakaya Diagram
// ==============================================

class NakayaDiagram {
    constructor(canvas) {
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d');
        this.width = canvas.width;
        this.height = canvas.height;

        this.draw();
    }

    draw() {
        this.ctx.clearRect(0, 0, this.width, this.height);

        // Background
        this.ctx.fillStyle = 'rgba(255, 255, 255, 0.05)';
        this.ctx.fillRect(0, 0, this.width, this.height);

        // Draw axes
        this.drawAxes();

        // Draw regions
        this.drawRegions();
    }

    drawAxes() {
        this.ctx.strokeStyle = 'rgba(255, 255, 255, 0.5)';
        this.ctx.lineWidth = 2;

        // X-axis (temperature)
        this.ctx.beginPath();
        this.ctx.moveTo(50, this.height - 30);
        this.ctx.lineTo(this.width - 20, this.height - 30);
        this.ctx.stroke();

        // Y-axis (humidity)
        this.ctx.beginPath();
        this.ctx.moveTo(50, 20);
        this.ctx.lineTo(50, this.height - 30);
        this.ctx.stroke();

        // Labels
        this.ctx.fillStyle = '#ffffff';
        this.ctx.font = '12px sans-serif';
        this.ctx.textAlign = 'center';

        // Temperature labels
        this.ctx.fillText('-40°C', 70, this.height - 10);
        this.ctx.fillText('0°C', this.width - 40, this.height - 10);

        // Humidity labels
        this.ctx.save();
        this.ctx.translate(20, this.height / 2);
        this.ctx.rotate(-Math.PI / 2);
        this.ctx.fillText('湿度', 0, 0);
        this.ctx.restore();
    }

    drawRegions() {
        const regions = [
            { x: 70, y: 40, width: 80, height: 80, label: '角柱', color: 'rgba(147, 197, 253, 0.3)' },
            { x: 150, y: 80, width: 70, height: 70, label: '樹枝状', color: 'rgba(96, 165, 250, 0.3)' },
            { x: 220, y: 110, width: 60, height: 60, label: '柱状', color: 'rgba(59, 130, 246, 0.3)' },
            { x: 280, y: 100, width: 70, height: 60, label: '針状', color: 'rgba(37, 99, 235, 0.3)' },
            { x: 350, y: 90, width: 80, height: 70, label: '板状', color: 'rgba(29, 78, 216, 0.3)' }
        ];

        for (const region of regions) {
            this.ctx.fillStyle = region.color;
            this.ctx.fillRect(region.x, region.y, region.width, region.height);

            this.ctx.strokeStyle = 'rgba(255, 255, 255, 0.4)';
            this.ctx.lineWidth = 1;
            this.ctx.strokeRect(region.x, region.y, region.width, region.height);

            this.ctx.fillStyle = '#ffffff';
            this.ctx.font = '11px sans-serif';
            this.ctx.textAlign = 'center';
            this.ctx.fillText(region.label, region.x + region.width / 2, region.y + region.height / 2 + 4);
        }
    }

    updatePoint(temperature, humidity) {
        // Map temperature (-40 to 0) to x position (70 to width-40)
        const x = 70 + ((temperature + 40) / 40) * (this.width - 110);

        // Map humidity (0 to 100) to y position (height-30 to 40)
        const y = (this.height - 30) - (humidity / 100) * (this.height - 70);

        const point = document.getElementById('currentPoint');
        if (point) {
            point.style.left = `${x}px`;
            point.style.top = `${y}px`;
        }
    }
}

// ==============================================
// Education Content
// ==============================================

const EDUCATION_CONTENT = {
    1: {
        title: '雪の結晶とは？',
        content: `雪（ゆき）の結晶（けっしょう）は、空（そら）の雲（くも）の中（なか）で水蒸気（すいじょうき）が凍（こお）ってできる氷（こおり）の粒（つぶ）です。

結晶はすべて六角形（ろっかくけい）の形（かたち）をしています。これは、水（みず）の分子（ぶんし）の並（なら）び方（かた）が六角形になっているからです。

雪の結晶は、雲の中を落（お）ちながら成長（せいちょう）します。その時（とき）の温度（おんど）や湿度（しつど）によって、いろいろな形に育（そだ）ちます。`
    },
    2: {
        title: '温度と結晶の形',
        content: `雪の結晶は、育つときの温度（おんど）によって形（かたち）が変（か）わります。

■ -2°C 付近（ふきん）
平（ひら）たい六角形（ろっかくけい）の「板状結晶（ばんじょうけっしょう）」

■ -5°C 付近
細長（ほそなが）い針（はり）のような「針状結晶（しんじょうけっしょう）」

■ -15°C 付近
枝（えだ）が複雑（ふくざつ）に分（わ）かれた「樹枝状結晶（じゅしじょうけっしょう）」

■ -30°C 付近
六角柱（ろっかくちゅう）の「柱状結晶（ちゅうじょうけっしょう）」

この関係（かんけい）を発見（はっけん）した中谷宇吉郎（なかやうきちろう）博士（はかせ）は、「雪は天（てん）から送（おく）られた手紙（てがみ）」という言葉（ことば）を残（のこ）しました。雪の形を見れば、空の様子（ようす）がわかるという意味（いみ）です。`
    },
    3: {
        title: '湿度の影響',
        content: `湿度（しつど）が高（たか）いと、雪の結晶（けっしょう）は速（はや）く成長（せいちょう）します。

■ 低湿度（ていしつど）
ゆっくり育（そだ）つので、細（ほそ）くて繊細（せんさい）な形になります。枝（えだ）が長（なが）く伸（の）びます。

■ 高湿度（こうしつど）
速く育つので、太（ふと）くてしっかりした形になります。枝の先（さき）が丸（まる）くなります。

湿度は「空気（くうき）の中（なか）にどれだけ水蒸気（すいじょうき）があるか」を表（あらわ）します。水蒸気が多（おお）いほど、結晶は早（はや）く大（おお）きくなります。`
    },
    4: {
        title: '同じ形がない理由',
        content: `「世界中（せかいじゅう）に同（おな）じ形（かたち）の雪の結晶（けっしょう）は2つとない」と言（い）われています。

その理由（りゆう）は、雪の結晶が育（そだ）つ環境（かんきょう）が一瞬一瞬（いっしゅんいっしゅん）変（か）わるからです。

雲（くも）の中（なか）を落（お）ちながら育つ間（あいだ）に、
・温度（おんど）が変わる
・湿度（しつど）が変わる
・風（かぜ）の影響（えいきょう）を受（う）ける

このような小（ちい）さな違（ちが）いが積（つ）み重（かさ）なって、1つ1つが違う形になるのです。

でも、六角形（ろっかくけい）の対称性（たいしょうせい）は必（かなら）ず守（まも）られます。これが雪の結晶の不思議（ふしぎ）で美（うつく）しいところです！`
    },
    5: {
        title: '雪の結晶の分類',
        content: `雪の結晶（けっしょう）には、たくさんの種類（しゅるい）があります。

国際雪氷分類（こくさいせっぴょうぶんるい）では、主（おも）に以下（いか）の形に分けられます：

■ 板状結晶（ばんじょうけっしょう）
平たい六角形の形。-2°C付近でできる。

■ 柱状結晶（ちゅうじょうけっしょう）
六角柱の形。-5°C や -30°C 付近でできる。

■ 樹枝状結晶（じゅしじょうけっしょう）
木の枝のように複雑に分かれた形。-15°C付近でできる。一番美しいと言われる形。

■ 針状結晶（しんじょうけっしょう）
細長い針のような形。-5°C付近でできる。

■ 角柱結晶（かくちゅうけっしょう）
短い六角柱の形。-8°C付近でできる。

このシミュレーターでは、温度と湿度を変えることでこれらの形の違いを見ることができます！`
    }
};

// ==============================================
// UI Controller
// ==============================================

class UIController {
    constructor(simulator, diagram) {
        this.simulator = simulator;
        this.diagram = diagram;

        this.initElements();
        this.attachEventListeners();
        this.updateUI();
    }

    initElements() {
        // Controls
        this.playPauseBtn = document.getElementById('playPauseBtn');
        this.resetBtn = document.getElementById('resetBtn');
        this.speedSelect = document.getElementById('speedSelect');
        this.snapshotBtn = document.getElementById('snapshotBtn');

        // Sliders
        this.temperatureSlider = document.getElementById('temperatureSlider');
        this.humiditySlider = document.getElementById('humiditySlider');

        // Displays
        this.temperatureValue = document.getElementById('temperatureValue');
        this.humidityValue = document.getElementById('humidityValue');
        this.crystalType = document.getElementById('crystalType');

        // Options
        this.particleToggle = document.getElementById('particleToggle');

        // Education
        this.eduButtons = document.querySelectorAll('.edu-btn');
        this.modal = document.getElementById('educationModal');
        this.modalTitle = document.getElementById('modalTitle');
        this.modalBody = document.getElementById('modalBody');
        this.modalClose = document.querySelector('.modal-close');

        // Live region
        this.liveRegion = document.getElementById('liveRegion');
    }

    attachEventListeners() {
        // Playback controls
        this.playPauseBtn.addEventListener('click', () => this.togglePlayPause());
        this.resetBtn.addEventListener('click', () => this.reset());
        this.speedSelect.addEventListener('change', (e) => this.changeSpeed(e.target.value));
        this.snapshotBtn.addEventListener('click', () => this.takeSnapshot());

        // Sliders
        this.temperatureSlider.addEventListener('input', (e) => this.changeTemperature(e.target.value));
        this.humiditySlider.addEventListener('input', (e) => this.changeHumidity(e.target.value));

        // Options
        this.particleToggle.addEventListener('change', (e) => this.toggleParticles(e.target.checked));

        // Education buttons
        this.eduButtons.forEach(btn => {
            btn.addEventListener('click', () => this.showEducation(btn.dataset.content));
        });

        // Modal
        this.modalClose.addEventListener('click', () => this.closeModal());
        this.modal.addEventListener('click', (e) => {
            if (e.target === this.modal) this.closeModal();
        });

        // Keyboard shortcuts
        document.addEventListener('keydown', (e) => this.handleKeyboard(e));
    }

    togglePlayPause() {
        if (this.simulator.isPlaying) {
            this.simulator.pause();
            this.playPauseBtn.innerHTML = '<span class="btn-icon">▶️</span><span class="btn-text">再生</span>';
            this.playPauseBtn.setAttribute('aria-label', '再生');
            this.announceToScreenReader('一時停止しました');
        } else {
            this.simulator.play();
            this.playPauseBtn.innerHTML = '<span class="btn-icon">⏸️</span><span class="btn-text">停止</span>';
            this.playPauseBtn.setAttribute('aria-label', '一時停止');
            this.announceToScreenReader('再生を開始しました');
        }
    }

    reset() {
        this.simulator.reset();
        this.playPauseBtn.innerHTML = '<span class="btn-icon">▶️</span><span class="btn-text">再生</span>';
        this.playPauseBtn.setAttribute('aria-label', '再生');
        this.announceToScreenReader('リセットしました');
    }

    changeSpeed(speed) {
        this.simulator.setSpeed(parseFloat(speed));
        this.announceToScreenReader(`再生速度を${speed}倍に変更しました`);
    }

    takeSnapshot() {
        this.simulator.takeSnapshot();
        this.announceToScreenReader('スナップショットを保存しました');
    }

    changeTemperature(temp) {
        const temperature = parseInt(temp);
        this.simulator.setTemperature(temperature);
        this.updateUI();
        this.announceToScreenReader(`温度を${temperature}度に変更しました`);
    }

    changeHumidity(humidity) {
        const humidityValue = parseInt(humidity);
        this.simulator.setHumidity(humidityValue);
        this.updateUI();

        let humidityLabel = '中';
        if (humidityValue < 33) humidityLabel = '低';
        else if (humidityValue > 66) humidityLabel = '高';

        this.announceToScreenReader(`湿度を${humidityLabel}に変更しました`);
    }

    toggleParticles(show) {
        this.simulator.toggleParticles(show);
        this.announceToScreenReader(show ? 'パーティクル表示をオンにしました' : 'パーティクル表示をオフにしました');
    }

    updateUI() {
        // Temperature
        this.temperatureValue.textContent = `${this.simulator.temperature}°C`;
        this.temperatureSlider.setAttribute('aria-valuenow', this.simulator.temperature);
        this.temperatureSlider.setAttribute('aria-valuetext', `${this.simulator.temperature}度`);

        // Humidity
        let humidityLabel = '中';
        if (this.simulator.humidity < 33) humidityLabel = '低';
        else if (this.simulator.humidity > 66) humidityLabel = '高';

        this.humidityValue.textContent = humidityLabel;
        this.humiditySlider.setAttribute('aria-valuenow', this.simulator.humidity);
        this.humiditySlider.setAttribute('aria-valuetext', `${humidityLabel}程度の湿度`);

        // Crystal type
        const pattern = CRYSTAL_PATTERNS[this.simulator.crystalType];
        this.crystalType.textContent = pattern.name;

        // Update diagram point
        this.diagram.updatePoint(this.simulator.temperature, this.simulator.humidity);
    }

    showEducation(contentId) {
        const content = EDUCATION_CONTENT[contentId];
        if (!content) return;

        this.modalTitle.textContent = content.title;
        this.modalBody.textContent = content.content;
        this.modal.classList.add('active');
        this.modal.setAttribute('aria-hidden', 'false');
        this.modalClose.focus();

        this.announceToScreenReader(`${content.title}の解説を表示しました`);
    }

    closeModal() {
        this.modal.classList.remove('active');
        this.modal.setAttribute('aria-hidden', 'true');
    }

    handleKeyboard(e) {
        // Ignore if modal is open
        if (this.modal.classList.contains('active')) {
            if (e.key === 'Escape') {
                this.closeModal();
            }
            return;
        }

        switch (e.key) {
            case ' ':
            case 'Spacebar':
                e.preventDefault();
                this.togglePlayPause();
                break;
            case 'r':
            case 'R':
                e.preventDefault();
                this.reset();
                break;
            case 'ArrowLeft':
                if (e.target === this.temperatureSlider) {
                    // Let default behavior handle it
                } else {
                    e.preventDefault();
                    const newTemp = Math.max(-40, this.simulator.temperature - 1);
                    this.temperatureSlider.value = newTemp;
                    this.changeTemperature(newTemp);
                }
                break;
            case 'ArrowRight':
                if (e.target === this.temperatureSlider) {
                    // Let default behavior handle it
                } else {
                    e.preventDefault();
                    const newTemp = Math.min(0, this.simulator.temperature + 1);
                    this.temperatureSlider.value = newTemp;
                    this.changeTemperature(newTemp);
                }
                break;
        }
    }

    announceToScreenReader(message) {
        if (this.liveRegion) {
            this.liveRegion.textContent = message;
            setTimeout(() => {
                this.liveRegion.textContent = '';
            }, 1000);
        }
    }
}

// ==============================================
// Initialize Application
// ==============================================

document.addEventListener('DOMContentLoaded', () => {
    // Get canvases
    const snowflakeCanvas = document.getElementById('snowflakeCanvas');
    const particleCanvas = document.getElementById('particleCanvas');
    const nakayaCanvas = document.getElementById('nakayaDiagram');

    // Create simulator and diagram
    const simulator = new SnowflakeSimulator(snowflakeCanvas, particleCanvas);
    const diagram = new NakayaDiagram(nakayaCanvas);

    // Create UI controller
    const ui = new UIController(simulator, diagram);

    // Handle window resize
    let resizeTimeout;
    window.addEventListener('resize', () => {
        clearTimeout(resizeTimeout);
        resizeTimeout = setTimeout(() => {
            // Redraw diagram
            diagram.draw();
            diagram.updatePoint(simulator.temperature, simulator.humidity);
        }, 250);
    });

    console.log('雪の結晶成長シミュレーション initialized successfully!');
});
