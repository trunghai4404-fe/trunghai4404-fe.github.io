// ===== 3D Neural Constellation Background =====
class NeuralConstellationBG {
    constructor() {
        this.container = document.getElementById("bg");
        if (!this.container || typeof THREE === "undefined") return;

        this.isMobile = window.innerWidth < 768;
        this.prefersReducedMotion = window.matchMedia &&
            window.matchMedia("(prefers-reduced-motion: reduce)").matches;

        this.nodeCount = this.isMobile ? 30 : 55;
        this.maxDist = this.isMobile ? 5.2 : 5.8;
        this.maxConnections = this.nodeCount * 5;

        this.bounds = { x: 28, y: 18, zMin: -16, zMax: 8 };
        this.mouseX = 0;
        this.mouseY = 0;
        this.scrollY = window.scrollY || 0;
        this.rafId = null;
        this.isPaused = document.hidden;

        this.nodes = [];
        this.scene = new THREE.Scene();
        this.camera = new THREE.PerspectiveCamera(
            55,
            window.innerWidth / window.innerHeight,
            0.1,
            1000
        );
        this.renderer = new THREE.WebGLRenderer({
            antialias: true,
            alpha: true,
            powerPreference: "high-performance"
        });

        this.init();
        this.createNodes();
        this.createLines();
        this.addEventListeners();
        this.renderOnce();
        if (!this.isPaused && !this.prefersReducedMotion) {
            this.animate();
        }
    }

    init() {
        this.renderer.setSize(window.innerWidth, window.innerHeight);
        this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
        this.renderer.setClearColor(0x000000, 0);
        this.renderer.domElement.className = "bg-canvas";
        this.container.appendChild(this.renderer.domElement);

        this.camera.position.z = 28;
    }

    createGlowTexture() {
        const canvas = document.createElement("canvas");
        canvas.width = 64;
        canvas.height = 64;
        const ctx = canvas.getContext("2d");

        const gradient = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
        gradient.addColorStop(0, "rgba(255, 255, 255, 1)");
        gradient.addColorStop(0.22, "rgba(224, 242, 254, 0.85)");
        gradient.addColorStop(0.55, "rgba(56, 189, 248, 0.28)");
        gradient.addColorStop(1, "rgba(0, 0, 0, 0)");

        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, 64, 64);

        const texture = new THREE.CanvasTexture(canvas);
        texture.needsUpdate = true;
        return texture;
    }

    createNodes() {
        const palette = [
            new THREE.Color(0x38bdf8),
            new THREE.Color(0x60a5fa),
            new THREE.Color(0x818cf8),
            new THREE.Color(0xa78bfa),
            new THREE.Color(0xe0f2fe)
        ];

        const positions = new Float32Array(this.nodeCount * 3);
        const colors = new Float32Array(this.nodeCount * 3);
        const { x: bx, y: by, zMin, zMax } = this.bounds;

        for (let i = 0; i < this.nodeCount; i++) {
            const x = (Math.random() - 0.5) * 2 * bx;
            const y = (Math.random() - 0.5) * 2 * by;
            const z = zMin + Math.random() * (zMax - zMin);

            const speedScale = this.prefersReducedMotion ? 0 : 0.018;
            const vx = (Math.random() - 0.5) * speedScale;
            const vy = (Math.random() - 0.5) * speedScale;
            const vz = (Math.random() - 0.5) * speedScale * 0.6;

            this.nodes.push({ x, y, z, vx, vy, vz });

            const i3 = i * 3;
            positions[i3] = x;
            positions[i3 + 1] = y;
            positions[i3 + 2] = z;

            const c = palette[i % palette.length];
            colors[i3] = c.r;
            colors[i3 + 1] = c.g;
            colors[i3 + 2] = c.b;
        }

        const geometry = new THREE.BufferGeometry();
        geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
        geometry.setAttribute("color", new THREE.BufferAttribute(colors, 3));

        const material = new THREE.PointsMaterial({
            size: 0.65,
            map: this.createGlowTexture(),
            vertexColors: true,
            transparent: true,
            opacity: 0.45,
            depthWrite: false,
            blending: THREE.AdditiveBlending,
            sizeAttenuation: true
        });

        this.nodePositions = positions;
        this.pointsMesh = new THREE.Points(geometry, material);
        this.scene.add(this.pointsMesh);
    }

    createLines() {
        const bufferSize = this.maxConnections * 2 * 3;
        this.linePositions = new Float32Array(bufferSize);
        this.lineColors = new Float32Array(bufferSize);

        const geometry = new THREE.BufferGeometry();
        geometry.setAttribute(
            "position",
            new THREE.BufferAttribute(this.linePositions, 3).setUsage(THREE.DynamicDrawUsage)
        );
        geometry.setAttribute(
            "color",
            new THREE.BufferAttribute(this.lineColors, 3).setUsage(THREE.DynamicDrawUsage)
        );
        geometry.setDrawRange(0, 0);

        const material = new THREE.LineBasicMaterial({
            vertexColors: true,
            transparent: true,
            opacity: 0.35,
            depthWrite: false,
            blending: THREE.AdditiveBlending
        });

        this.linesMesh = new THREE.LineSegments(geometry, material);
        this.scene.add(this.linesMesh);
    }

    addEventListeners() {
        window.addEventListener("resize", () => this.onWindowResize());
        document.addEventListener("mousemove", (e) => {
            this.mouseX = (e.clientX / window.innerWidth) - 0.5;
            this.mouseY = (e.clientY / window.innerHeight) - 0.5;
        });
        window.addEventListener("scroll", () => {
            this.scrollY = window.scrollY || 0;
        }, { passive: true });
        document.addEventListener("visibilitychange", () => {
            this.isPaused = document.hidden;
            if (this.isPaused) {
                if (this.rafId !== null) {
                    cancelAnimationFrame(this.rafId);
                    this.rafId = null;
                }
            } else {
                this.animate();
            }
        });
    }

    onWindowResize() {
        this.camera.aspect = window.innerWidth / window.innerHeight;
        this.camera.updateProjectionMatrix();
        this.renderer.setSize(window.innerWidth, window.innerHeight);
    }

    updateConstellation() {
        const { x: bx, y: by, zMin, zMax } = this.bounds;
        const maxDistSq = this.maxDist * this.maxDist;
        let vertexPos = 0;
        let connections = 0;

        for (let i = 0; i < this.nodeCount; i++) {
            const n = this.nodes[i];
            n.x += n.vx;
            n.y += n.vy;
            n.z += n.vz;

            if (n.x < -bx || n.x > bx) n.vx *= -1;
            if (n.y < -by || n.y > by) n.vy *= -1;
            if (n.z < zMin || n.z > zMax) n.vz *= -1;

            const i3 = i * 3;
            this.nodePositions[i3] = n.x;
            this.nodePositions[i3 + 1] = n.y;
            this.nodePositions[i3 + 2] = n.z;
        }

        this.pointsMesh.geometry.attributes.position.needsUpdate = true;

        for (let i = 0; i < this.nodeCount; i++) {
            if (connections >= this.maxConnections) break;
            const a = this.nodes[i];

            for (let j = i + 1; j < this.nodeCount; j++) {
                if (connections >= this.maxConnections) break;
                const b = this.nodes[j];
                const dx = a.x - b.x;
                const dy = a.y - b.y;
                const dz = a.z - b.z;
                const distSq = dx * dx + dy * dy + dz * dz;

                if (distSq < maxDistSq) {
                    const dist = Math.sqrt(distSq);
                    const intensity = (1 - dist / this.maxDist) * 0.45;
                    const cr = 0.22 * intensity;
                    const cg = 0.56 * intensity;
                    const cb = 0.98 * intensity;

                    this.linePositions[vertexPos] = a.x;
                    this.linePositions[vertexPos + 1] = a.y;
                    this.linePositions[vertexPos + 2] = a.z;
                    this.lineColors[vertexPos] = cr;
                    this.lineColors[vertexPos + 1] = cg;
                    this.lineColors[vertexPos + 2] = cb;

                    this.linePositions[vertexPos + 3] = b.x;
                    this.linePositions[vertexPos + 4] = b.y;
                    this.linePositions[vertexPos + 5] = b.z;
                    this.lineColors[vertexPos + 3] = cr;
                    this.lineColors[vertexPos + 4] = cg;
                    this.lineColors[vertexPos + 5] = cb;

                    vertexPos += 6;
                    connections++;
                }
            }
        }

        const lineGeo = this.linesMesh.geometry;
        lineGeo.setDrawRange(0, connections * 2);
        lineGeo.attributes.position.needsUpdate = true;
        lineGeo.attributes.color.needsUpdate = true;
    }

    renderOnce() {
        this.updateConstellation();
        this.renderer.render(this.scene, this.camera);
    }

    animate() {
        if (this.isPaused) return;
        this.rafId = requestAnimationFrame(() => this.animate());

        this.updateConstellation();

        const targetX = this.mouseX * 4.5;
        const targetY = -this.mouseY * 3.5 - this.scrollY * 0.004;
        this.camera.position.x += (targetX - this.camera.position.x) * 0.035;
        this.camera.position.y += (targetY - this.camera.position.y) * 0.035;
        this.camera.lookAt(0, -this.scrollY * 0.002, 0);

        this.renderer.render(this.scene, this.camera);
    }
}

new NeuralConstellationBG();
