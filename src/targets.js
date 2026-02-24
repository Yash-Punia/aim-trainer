import * as THREE from 'three';

export const DIFFICULTY_CONFIGS = {
  easy:   { count: 5,  radius: 0.5,  speed: 2.0 },
  medium: { count: 8,  radius: 0.35, speed: 3.5 },
  hard:   { count: 12, radius: 0.22, speed: 5.5 },
};

// Room bounds for bouncing
const BOUNDS = {
  xMin: -9, xMax: 9,
  yMin: 0.8, yMax: 7,
  zMin: -9, zMax: 9,
};

function randomInRange(min, max) {
  return min + Math.random() * (max - min);
}

function randomPosition(radius) {
  return new THREE.Vector3(
    randomInRange(BOUNDS.xMin + radius, BOUNDS.xMax - radius),
    randomInRange(BOUNDS.yMin + radius, BOUNDS.yMax - radius),
    randomInRange(BOUNDS.zMin + radius, BOUNDS.zMax - radius),
  );
}

function randomVelocity(speed) {
  const dir = new THREE.Vector3(
    Math.random() - 0.5,
    Math.random() - 0.5,
    Math.random() - 0.5,
  ).normalize();
  return dir.multiplyScalar(speed);
}

export class TargetManager {
  constructor(scene) {
    this._scene = scene;
    this._pool = [];   // all created meshes
    this._active = []; // currently visible/moving meshes
    this._config = null;
    this._geo = null;
    this._mat = null;
  }

  spawnInitial(config) {
    this._config = config;
    this._active = [];

    // Shared geometry + material (created once, reused)
    if (!this._geo) {
      this._geo = new THREE.SphereGeometry(1, 20, 20); // radius 1; scaled per-mesh
      this._mat = new THREE.MeshPhongMaterial({
        color: 0xff3a3a,
        emissive: 0x550000,
        shininess: 60,
      });
    }

    // Hide all pooled meshes
    for (const m of this._pool) {
      m.visible = false;
      this._scene.remove(m);
    }

    // Spawn `count` targets
    for (let i = 0; i < config.count; i++) {
      this._spawnOne();
    }
  }

  _spawnOne() {
    if (!this._config) return;

    const r = this._config.radius;
    let mesh;

    // Reuse from pool if available
    const idle = this._pool.find(m => !this._active.includes(m));
    if (idle) {
      mesh = idle;
      mesh.scale.setScalar(r);
      mesh.visible = true;
    } else {
      mesh = new THREE.Mesh(this._geo, this._mat);
      mesh.scale.setScalar(r);
      mesh.castShadow = true;
      this._pool.push(mesh);
      this._scene.add(mesh);
    }

    mesh.position.copy(randomPosition(r));
    mesh.userData.velocity = randomVelocity(this._config.speed);
    mesh.visible = true;

    if (!this._active.includes(mesh)) {
      this._active.push(mesh);
    }

    if (!this._scene.children.includes(mesh)) {
      this._scene.add(mesh);
    }
  }

  update(dt) {
    if (!this._config) return;
    const r = this._config.radius;

    for (const mesh of this._active) {
      const vel = mesh.userData.velocity;
      mesh.position.addScaledVector(vel, dt);

      // Bounce on each axis — use Math.abs to enforce sign, prevents tunneling
      if (mesh.position.x - r < BOUNDS.xMin) {
        mesh.position.x = BOUNDS.xMin + r;
        vel.x = Math.abs(vel.x);
      } else if (mesh.position.x + r > BOUNDS.xMax) {
        mesh.position.x = BOUNDS.xMax - r;
        vel.x = -Math.abs(vel.x);
      }

      if (mesh.position.y - r < BOUNDS.yMin) {
        mesh.position.y = BOUNDS.yMin + r;
        vel.y = Math.abs(vel.y);
      } else if (mesh.position.y + r > BOUNDS.yMax) {
        mesh.position.y = BOUNDS.yMax - r;
        vel.y = -Math.abs(vel.y);
      }

      if (mesh.position.z - r < BOUNDS.zMin) {
        mesh.position.z = BOUNDS.zMin + r;
        vel.z = Math.abs(vel.z);
      } else if (mesh.position.z + r > BOUNDS.zMax) {
        mesh.position.z = BOUNDS.zMax - r;
        vel.z = -Math.abs(vel.z);
      }
    }
  }

  /** Called when a target is hit. Returns true if mesh was in active list. */
  onHit(mesh) {
    const idx = this._active.indexOf(mesh);
    if (idx === -1) return false;

    this._active.splice(idx, 1);
    mesh.visible = false;

    // Respawn after short delay
    setTimeout(() => {
      if (!this._config) return; // game ended
      this._spawnOne();
    }, 400);

    return true;
  }

  get meshes() {
    return this._active;
  }

  clear() {
    this._config = null;
    for (const m of this._pool) {
      m.visible = false;
    }
    this._active = [];
  }
}
