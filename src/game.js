import * as THREE from 'three';
import { PointerLockControls } from 'three/addons/controls/PointerLockControls.js';
import { TargetManager, DIFFICULTY_CONFIGS } from './targets.js';
import { AudioManager } from './audio.js';
import { HUD } from './hud.js';

const ROUND_DURATION = 60; // seconds

export class Game {
  constructor() {
    this._state = 'menu'; // 'menu' | 'playing' | 'results'
    this._hits = 0;
    this._misses = 0;
    this._timeLeft = ROUND_DURATION;
    this._difficulty = 'easy';
    this._lastTime = null;

    this._renderer = null;
    this._scene = null;
    this._camera = null;
    this._controls = null;
    this._raycaster = new THREE.Raycaster();
    this._center = new THREE.Vector2(0, 0);

    this._targets = null;
    this._audio = null;
    this._hud = null;
  }

  init() {
    this._buildRenderer();
    this._buildScene();
    this._buildCamera();
    this._buildLighting();
    this._buildRoom();

    this._targets = new TargetManager(this._scene);
    this._audio = new AudioManager();
    this._hud = new HUD();

    this._buildControls();
    this._wireUI();

    // Kick off render loop
    this._renderer.setAnimationLoop((t) => this._loop(t));

    return this;
  }

  // ─── Renderer ───────────────────────────────────────────────────────────────

  _buildRenderer() {
    this._renderer = new THREE.WebGLRenderer({ antialias: true });
    this._renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this._renderer.setSize(window.innerWidth, window.innerHeight);
    this._renderer.shadowMap.enabled = true;
    this._renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    document.body.prepend(this._renderer.domElement);

    window.addEventListener('resize', () => {
      this._camera.aspect = window.innerWidth / window.innerHeight;
      this._camera.updateProjectionMatrix();
      this._renderer.setSize(window.innerWidth, window.innerHeight);
    });
  }

  // ─── Scene / Camera ─────────────────────────────────────────────────────────

  _buildScene() {
    this._scene = new THREE.Scene();
    this._scene.background = new THREE.Color(0x111318);
    this._scene.fog = new THREE.Fog(0x111318, 15, 35);
  }

  _buildCamera() {
    this._camera = new THREE.PerspectiveCamera(
      75,
      window.innerWidth / window.innerHeight,
      0.1,
      100,
    );
    this._camera.position.set(0, 1.7, 0);
  }

  // ─── Lighting ────────────────────────────────────────────────────────────────

  _buildLighting() {
    // Ambient
    this._scene.add(new THREE.AmbientLight(0xffffff, 0.3));

    // Main overhead point light (casts shadows)
    const main = new THREE.PointLight(0xffffff, 1.8, 30);
    main.position.set(0, 6, 0);
    main.castShadow = true;
    main.shadow.mapSize.set(1024, 1024);
    this._scene.add(main);

    // Accent lights
    const accent1 = new THREE.PointLight(0x4488ff, 0.8, 20);
    accent1.position.set(-7, 4, -7);
    this._scene.add(accent1);

    const accent2 = new THREE.PointLight(0xff6644, 0.6, 20);
    accent2.position.set(7, 3, 7);
    this._scene.add(accent2);
  }

  // ─── Room ────────────────────────────────────────────────────────────────────

  _buildRoom() {
    const floorMat = new THREE.MeshLambertMaterial({ color: 0x2a2a35 });
    const wallMat = new THREE.MeshLambertMaterial({ color: 0x1e1e28, side: THREE.FrontSide });
    const ceilMat = new THREE.MeshLambertMaterial({ color: 0x18181f });

    const roomSize = 18; // ±9
    const roomHeight = 8;

    // Floor
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(roomSize, roomSize), floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = 0;
    floor.receiveShadow = true;
    this._scene.add(floor);

    // Ceiling
    const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(roomSize, roomSize), ceilMat);
    ceiling.rotation.x = Math.PI / 2;
    ceiling.position.y = roomHeight;
    this._scene.add(ceiling);

    // Four walls: front, back, left, right
    const wallDefs = [
      { pos: [0, roomHeight / 2, -roomSize / 2], ry: 0 },          // north
      { pos: [0, roomHeight / 2,  roomSize / 2], ry: Math.PI },     // south
      { pos: [-roomSize / 2, roomHeight / 2, 0], ry:  Math.PI / 2 },// west
      { pos: [ roomSize / 2, roomHeight / 2, 0], ry: -Math.PI / 2 },// east
    ];

    for (const { pos, ry } of wallDefs) {
      const wall = new THREE.Mesh(
        new THREE.PlaneGeometry(roomSize, roomHeight),
        wallMat,
      );
      wall.position.set(...pos);
      wall.rotation.y = ry;
      wall.receiveShadow = true;
      this._scene.add(wall);
    }
  }

  // ─── Controls ────────────────────────────────────────────────────────────────

  _buildControls() {
    this._controls = new PointerLockControls(this._camera, document.body);
    this._scene.add(this._controls.getObject());

    this._controls.addEventListener('unlock', () => {
      if (this._state === 'playing') {
        // Pointer was unlocked mid-game (e.g. Escape key) — go back to menu
        this._state = 'menu';
        this._targets.clear();
        this._hud.showMenu();
      }
    });

    // Use mousedown to avoid phantom first-shot from the lock click
    document.addEventListener('mousedown', (e) => {
      if (this._state !== 'playing') return;
      if (!this._controls.isLocked) return;
      if (e.button !== 0) return;
      this._shoot();
    });
  }

  // ─── UI Wiring ───────────────────────────────────────────────────────────────

  _wireUI() {
    // Difficulty buttons
    const diffBtns = document.querySelectorAll('.diff-btn');
    diffBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        diffBtns.forEach(b => b.classList.remove('selected'));
        btn.classList.add('selected');
        this._difficulty = btn.dataset.diff;
      });
    });

    // Start button
    document.getElementById('start-btn').addEventListener('click', () => {
      this._controls.lock();
      // We start the game once the pointer is actually locked
      this._controls.addEventListener('lock', () => this._startGame(), { once: true });
    });

    // Play-again button
    document.getElementById('play-again-btn').addEventListener('click', () => {
      this._hud.hideResults();
      this._controls.lock();
      this._controls.addEventListener('lock', () => this._startGame(), { once: true });
    });
  }

  // ─── Game State ──────────────────────────────────────────────────────────────

  _startGame() {
    this._hits = 0;
    this._misses = 0;
    this._timeLeft = ROUND_DURATION;
    this._lastTime = null;
    this._state = 'playing';

    const config = DIFFICULTY_CONFIGS[this._difficulty];
    this._targets.spawnInitial(config);

    this._hud.showPlaying();
    this._hud.update(this._timeLeft, this._hits, this._misses);
  }

  _endGame() {
    this._state = 'results';
    this._targets.clear();
    this._controls.unlock();
    this._audio.playGameEnd();

    const total = this._hits + this._misses;
    const accuracy = total > 0 ? Math.round((this._hits / total) * 100) : 0;
    // Score: hits × accuracy bonus
    const score = Math.round(this._hits * (1 + accuracy / 100));

    this._hud.showResults({
      hits: this._hits,
      misses: this._misses,
      accuracy,
      score,
    });
  }

  // ─── Shooting ────────────────────────────────────────────────────────────────

  _shoot() {
    this._raycaster.setFromCamera(this._center, this._camera);
    const intersects = this._raycaster.intersectObjects(this._targets.meshes);

    if (intersects.length > 0) {
      const hit = intersects[0].object;
      this._targets.onHit(hit);
      this._hits++;
      this._audio.playHit();
    } else {
      this._misses++;
      this._audio.playMiss();
    }

    this._hud.update(this._timeLeft, this._hits, this._misses);
  }

  // ─── Loop ─────────────────────────────────────────────────────────────────────

  _loop(t) {
    if (this._lastTime === null) {
      this._lastTime = t;
    }

    let dt = (t - this._lastTime) / 1000;
    this._lastTime = t;

    // Cap dt to avoid spiral-of-death on tab switch / focus regain
    if (dt > 0.1) dt = 0.1;

    if (this._state === 'playing') {
      this._timeLeft -= dt;
      if (this._timeLeft <= 0) {
        this._timeLeft = 0;
        this._hud.update(0, this._hits, this._misses);
        this._endGame();
      } else {
        this._targets.update(dt);
        this._hud.update(this._timeLeft, this._hits, this._misses);
      }
    }

    this._renderer.render(this._scene, this._camera);
  }
}
