import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

// Configuration
const CONFIG = {
    baseCount: 40,
    radius: 2,
    height: 15,
    turns: 3,
    tubeRadius: 0.2,
    ballRadius: 0.4,
    colors: {
        A: 0xef4444, // Red
        T: 0x3b82f6, // Blue
        G: 0x22c55e, // Green
        C: 0xeab308, // Yellow
        backbone: 0xcbd5e1
    }
};

class DNAApp {
    constructor() {
        this.container = document.getElementById('canvas-container');
        this.scene = null;
        this.camera = null;
        this.renderer = null;
        this.controls = null;
        this.dnaGroup = null;
        this.isRotating = true;

        this.init();
        this.createDNA();
        this.addLighting();
        this.animate();
        this.setupEventListeners();
    }

    init() {
        // Scene
        this.scene = new THREE.Scene();
        this.scene.background = new THREE.Color(0x0f172a);
        this.scene.fog = new THREE.FogExp2(0x0f172a, 0.035);

        // Camera
        this.camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 100);
        this.camera.position.set(0, 0, 15);

        // Renderer
        this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
        this.renderer.setSize(window.innerWidth, window.innerHeight);
        this.renderer.setPixelRatio(window.devicePixelRatio);
        this.renderer.shadowMap.enabled = true;
        this.container.appendChild(this.renderer.domElement);

        // Controls
        this.controls = new OrbitControls(this.camera, this.renderer.domElement);
        this.controls.enableDamping = true;
        this.controls.dampingFactor = 0.05;
        this.controls.autoRotate = false; // We handle rotation manually
    }

    addLighting() {
        const ambientLight = new THREE.AmbientLight(0xffffff, 0.4);
        this.scene.add(ambientLight);

        const pointLight1 = new THREE.PointLight(0xffffff, 1);
        pointLight1.position.set(10, 10, 10);
        this.scene.add(pointLight1);

        const pointLight2 = new THREE.PointLight(0xffffff, 1);
        pointLight2.position.set(-10, -10, 10);
        this.scene.add(pointLight2);

        // Glow effect hint
        const spotLight = new THREE.SpotLight(0x38bdf8, 5);
        spotLight.position.set(0, 10, 0);
        spotLight.angle = Math.PI / 4;
        spotLight.penumbra = 0.5;
        this.scene.add(spotLight);
    }

    createDNA() {
        this.dnaGroup = new THREE.Group();
        
        // Materials
        const backboneMaterial = new THREE.MeshPhysicalMaterial({
            color: CONFIG.colors.backbone,
            metalness: 0.3,
            roughness: 0.2,
            clearcoat: 1.0
        });

        // Loop to create base pairs
        for (let i = 0; i < CONFIG.baseCount; i++) {
            const t = i / (CONFIG.baseCount - 1);
            const angle = t * Math.PI * 2 * CONFIG.turns;
            const y = (t - 0.5) * CONFIG.height;

            // Coordinates for backbone strands
            const x1 = Math.cos(angle) * CONFIG.radius;
            const z1 = Math.sin(angle) * CONFIG.radius;
            const x2 = Math.cos(angle + Math.PI) * CONFIG.radius;
            const z2 = Math.sin(angle + Math.PI) * CONFIG.radius;

            // Random base pair choice
            const isAT = Math.random() > 0.5; // True for A-T, False for G-C
            const isOrder = Math.random() > 0.5; // Swap order
            
            let color1, color2;
            if (isAT) {
                color1 = isOrder ? CONFIG.colors.A : CONFIG.colors.T;
                color2 = isOrder ? CONFIG.colors.T : CONFIG.colors.A;
            } else {
                color1 = isOrder ? CONFIG.colors.G : CONFIG.colors.C;
                color2 = isOrder ? CONFIG.colors.C : CONFIG.colors.G;
            }

            // Create Spheres (Nucleotides)
            this.createSphere(x1, y, z1, color1);
            this.createSphere(x2, y, z2, color2);

            // Connector (Hydrogen bond)
            const connection = this.createCylinder(x1, y, z1, x2, y, z2, 0xffffff, 0.05);
            connection.material.transparent = true;
            connection.material.opacity = 0.3;
            this.dnaGroup.add(connection);

            // Connect to previous backbone (if not first)
            if (i > 0) {
                const prevT = (i - 1) / (CONFIG.baseCount - 1);
                const prevAngle = prevT * Math.PI * 2 * CONFIG.turns;
                const prevY = (prevT - 0.5) * CONFIG.height;

                const px1 = Math.cos(prevAngle) * CONFIG.radius;
                const pz1 = Math.sin(prevAngle) * CONFIG.radius;
                const px2 = Math.cos(prevAngle + Math.PI) * CONFIG.radius;
                const pz2 = Math.sin(prevAngle + Math.PI) * CONFIG.radius;

                // Backbone segments
                this.dnaGroup.add(this.createCylinder(px1, prevY, pz1, x1, y, z1, CONFIG.colors.backbone, 0.1));
                this.dnaGroup.add(this.createCylinder(px2, prevY, pz2, x2, y, z2, CONFIG.colors.backbone, 0.1));
            }
        }

        // Center the group
        // this.dnaGroup.position.y = -CONFIG.height / 2;
        this.scene.add(this.dnaGroup);
    }

    createSphere(x, y, z, color) {
        const geometry = new THREE.SphereGeometry(CONFIG.ballRadius, 32, 32);
        const material = new THREE.MeshPhysicalMaterial({
            color: color,
            metalness: 0.1,
            roughness: 0.3,
            clearcoat: 0.8
        });
        const sphere = new THREE.Mesh(geometry, material);
        sphere.position.set(x, y, z);
        this.dnaGroup.add(sphere);
        return sphere;
    }

    createCylinder(x1, y1, z1, x2, y2, z2, color, radius) {
        const start = new THREE.Vector3(x1, y1, z1);
        const end = new THREE.Vector3(x2, y2, z2);
        const distance = start.distanceTo(end);
        
        const geometry = new THREE.CylinderGeometry(radius, radius, distance, 16);
        const material = new THREE.MeshStandardMaterial({ color: color });
        const cylinder = new THREE.Mesh(geometry, material);
        
        // Position and Rotation
        const center = end.clone().add(start).multiplyScalar(0.5);
        cylinder.position.copy(center);
        
        cylinder.lookAt(end);
        cylinder.rotateX(Math.PI / 2); // Cylinder default points up, need to align

        return cylinder;
    }

    animate() {
        requestAnimationFrame(() => this.animate());

        if (this.isRotating && this.dnaGroup) {
            this.dnaGroup.rotation.y += 0.005;
        }

        this.controls.update();
        this.renderer.render(this.scene, this.camera);
    }

    setupEventListeners() {
        window.addEventListener('resize', () => {
            this.camera.aspect = window.innerWidth / window.innerHeight;
            this.camera.updateProjectionMatrix();
            this.renderer.setSize(window.innerWidth, window.innerHeight);
        });

        document.getElementById('toggle-rotation').addEventListener('click', (e) => {
            this.isRotating = !this.isRotating;
            e.target.textContent = this.isRotating ? 'Pause Rotation' : 'Resume Rotation';
        });

        document.getElementById('reset-view').addEventListener('click', () => {
            this.camera.position.set(0, 0, 15);
            this.controls.target.set(0, 0, 0);
            this.dnaGroup.rotation.set(0,0,0);
        });
    }
}

// Initialize App
new DNAApp();
