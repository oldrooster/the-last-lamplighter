import * as THREE from 'three';
import { AutoScale } from './autoScale.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

const MAX_PIXELS = 1920 * 1200;

/**
 * Owns how a frame gets drawn. Low draws straight to the screen; High adds a soft
 * glow around lights (bloom), which suits the lanterns, and lowers sharpness if slow.
 */
export class Graphics {
  quality = null;
  auto = new AutoScale();

  constructor(renderer, camera) {
    Object.assign(this, { renderer, camera });
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
  }

  set(quality) {
    if (quality === this.quality) return;
    this.quality = quality;
    if (quality === 'high' && !this.composer) {
      this.composer = new EffectComposer(this.renderer);
      this.pass = new RenderPass(new THREE.Scene(), this.camera);
      this.composer.addPass(this.pass);
      this.composer.addPass(new UnrealBloomPass(new THREE.Vector2(1, 1), 0.55, 0.5, 0.8));
      this.composer.addPass(new OutputPass());
    }
    this.auto.reset();
    this.resize();
  }

  resize() {
    const w = innerWidth, h = innerHeight;
    const ratio = Math.min(devicePixelRatio, this.quality === 'high' ? 1.5 : 1.25, Math.sqrt(MAX_PIXELS / (w * h))) * this.auto.scale;
    this.renderer.setPixelRatio(ratio);
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    if (this.composer) {
      this.composer.setPixelRatio(ratio);
      this.composer.setSize(w, h);
    }
  }

  watch(ms) { if (this.auto.add(ms)) this.resize(); }

  render(scene) {
    if (this.quality === 'high') {
      this.pass.scene = scene;
      this.composer.render();
    } else {
      this.renderer.render(scene, this.camera);
    }
  }
}
