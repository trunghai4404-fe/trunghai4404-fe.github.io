// ===== Three.js 3D Background =====
class Portfolio3DBackground {
    constructor() {
        this.container = document.getElementById("bg");
        this.scene = new THREE.Scene();
        this.camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
        this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });

        this.particles = null;
        this.geometries = [];
        this.mouseX = 0;
        this.mouseY = 0;
        this.targetRotationX = 0;
        this.targetRotationY = 0;

        this.init();
        this.createParticles();
        this.createFloatingShapes();
        this.animate();
        this.addEventListeners();
    }

    init() {
        this.renderer.setSize(window.innerWidth, window.innerHeight);
        this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
        this.renderer.setClearColor(0x000000, 0);
        this.container.appendChild(this.renderer.domElement);

        this.camera.position.z = 30;

        // Add ambient light
        const ambientLight = new THREE.AmbientLight(0x404040, 0.5);
        this.scene.add(ambientLight);

        // Add point lights
        const light1 = new THREE.PointLight(0x00d4ff, 1, 100);
        light1.position.set(10, 10, 10);
        this.scene.add(light1);

        const light2 = new THREE.PointLight(0x7b2cbf, 1, 100);
        light2.position.set(-10, -10, 10);
        this.scene.add(light2);
    }

    createParticles() {
        const particlesGeometry = new THREE.BufferGeometry();
        const particlesCount = 2000;

        const positions = new Float32Array(particlesCount * 3);
        const colors = new Float32Array(particlesCount * 3);

        const color1 = new THREE.Color(0x00d4ff);
        const color2 = new THREE.Color(0x7b2cbf);

        for (let i = 0; i < particlesCount * 3; i += 3) {
            positions[i] = (Math.random() - 0.5) * 100;
            positions[i + 1] = (Math.random() - 0.5) * 100;
            positions[i + 2] = (Math.random() - 0.5) * 100;

            const mixedColor = color1.clone().lerp(color2, Math.random());
            colors[i] = mixedColor.r;
            colors[i + 1] = mixedColor.g;
            colors[i + 2] = mixedColor.b;
        }

        particlesGeometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
        particlesGeometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));

        const particlesMaterial = new THREE.PointsMaterial({
            size: 0.3,
            vertexColors: true,
            transparent: true,
            opacity: 0.8,
            sizeAttenuation: true
        });

        this.particles = new THREE.Points(particlesGeometry, particlesMaterial);
        this.scene.add(this.particles);
    }

    createFloatingShapes() {
        // Create icosahedrons
        const geometry1 = new THREE.IcosahedronGeometry(2, 0);
        const material1 = new THREE.MeshPhongMaterial({
            color: 0x00d4ff,
            wireframe: true,
            transparent: true,
            opacity: 0.3
        });

        const shape1 = new THREE.Mesh(geometry1, material1);
        shape1.position.set(-15, 5, -10);
        this.scene.add(shape1);
        this.geometries.push({ mesh: shape1, speed: 0.002, axis: 'y' });

        const geometry2 = new THREE.OctahedronGeometry(1.5, 0);
        const material2 = new THREE.MeshPhongMaterial({
            color: 0x7b2cbf,
            wireframe: true,
            transparent: true,
            opacity: 0.3
        });

        const shape2 = new THREE.Mesh(geometry2, material2);
        shape2.position.set(15, -5, -15);
        this.scene.add(shape2);
        this.geometries.push({ mesh: shape2, speed: 0.003, axis: 'x' });

        const geometry3 = new THREE.TorusGeometry(3, 0.5, 16, 100);
        const material3 = new THREE.MeshPhongMaterial({
            color: 0x00d4ff,
            wireframe: true,
            transparent: true,
            opacity: 0.2
        });

        const shape3 = new THREE.Mesh(geometry3, material3);
        shape3.position.set(20, 10, -20);
        this.scene.add(shape3);
        this.geometries.push({ mesh: shape3, speed: 0.001, axis: 'z' });

        const geometry4 = new THREE.IcosahedronGeometry(1, 0);
        const material4 = new THREE.MeshPhongMaterial({
            color: 0x7b2cbf,
            wireframe: true,
            transparent: true,
            opacity: 0.4
        });

        const shape4 = new THREE.Mesh(geometry4, material4);
        shape4.position.set(-20, -10, -12);
        this.scene.add(shape4);
        this.geometries.push({ mesh: shape4, speed: 0.004, axis: 'y' });
    }

    addEventListeners() {
        window.addEventListener('resize', () => this.onWindowResize());
        document.addEventListener('mousemove', (e) => this.onMouseMove(e));
    }

    onWindowResize() {
        this.camera.aspect = window.innerWidth / window.innerHeight;
        this.camera.updateProjectionMatrix();
        this.renderer.setSize(window.innerWidth, window.innerHeight);
    }

    onMouseMove(event) {
        this.mouseX = (event.clientX - window.innerWidth / 2) * 0.001;
        this.mouseY = (event.clientY - window.innerHeight / 2) * 0.001;
    }

    animate() {
        requestAnimationFrame(() => this.animate());

        // Rotate particles
        if (this.particles) {
            this.particles.rotation.x += 0.0002;
            this.particles.rotation.y += 0.0003;
        }

        // Smooth camera movement based on mouse
        this.targetRotationX += (this.mouseY - this.targetRotationX) * 0.05;
        this.targetRotationY += (this.mouseX - this.targetRotationY) * 0.05;

        this.camera.position.x += (this.targetRotationY * 50 - this.camera.position.x) * 0.02;
        this.camera.position.y += (-this.targetRotationX * 50 - this.camera.position.y) * 0.02;
        this.camera.lookAt(this.scene.position);

        // Animate floating shapes
        this.geometries.forEach((geo, index) => {
            if (geo.axis === 'x') geo.mesh.rotation.x += geo.speed;
            if (geo.axis === 'y') geo.mesh.rotation.y += geo.speed;
            if (geo.axis === 'z') geo.mesh.rotation.z += geo.speed;

            // Add gentle floating movement
            geo.mesh.position.y += Math.sin(Date.now() * 0.001 + index) * 0.02;
        });

        this.renderer.render(this.scene, this.camera);
    }
}

// ===== Initialize Three.js Background =====
const portfolio3D = new Portfolio3DBackground();

