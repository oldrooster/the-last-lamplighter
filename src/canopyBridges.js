// Draws the Canopy Walk's rope bridges (bridges.js has the rules): planks that sway and sag with
// the sim, rope rails and hangers, posts at each end, rotten planks darker and mossy, snapped
// bridges standing on end with an axe in the post, and leaves streaming across ahead of a gust.
import * as THREE from 'three';
import { Batch, mat, softDot } from './build.js';
import { setSurface, textured } from './surfaces.js';
import { toWorld } from './physics.js';
import { BRIDGE, toppled } from './bridges.js';

/** One plank's shape, with its surface and colour, for instancing. */
function plankGeo() {
  const g = new THREE.BoxGeometry(BRIDGE.width, BRIDGE.thick, BRIDGE.plank).translate(0, -BRIDGE.thick / 2, 0).toNonIndexed();
  g.deleteAttribute('uv');
  setSurface(g, 'planks');
  const n = g.attributes.position.count, cols = new Float32Array(n * 3).fill(1);
  g.setAttribute('color', new THREE.BufferAttribute(cols, 3));
  return g;
}

export function bridgesView(scene, course) {
  const wood = textured(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, flatShading: true }));
  const rope = mat('#9a8458', { roughness: 0.95 });
  const geo = plankGeo(), ropeGeo = new THREE.BoxGeometry(0.05, 0.05, 1), hangGeo = new THREE.CylinderGeometry(0.02, 0.02, 1, 4).translate(0, 0.5, 0);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1), sc = new THREE.Vector3();
  const colors = ['#9a7650', '#8a6a46', '#a07c54'], rotten = new THREE.Color('#4f5a34');
  const posts = new Batch();

  const bridges = course.bridges.map((b) => {
    const n = b.planks.length;
    const planks = new THREE.InstancedMesh(geo, wood, n);
    b.planks.forEach((p, i) => planks.setColorAt(i, p.rotten ? rotten : new THREE.Color(colors[i % 3])));
    planks.castShadow = planks.receiveShadow = true;
    const ropes = new THREE.InstancedMesh(ropeGeo, rope, n * 2), hangers = new THREE.InstancedMesh(hangGeo, rope, n * 2);
    scene.add(planks, ropes, hangers);
    // Posts at both ends, both sides, with the ropes tied round them.
    for (const [k, y] of [[0, b.y0], [1, b.y1]]) {
      for (const side of [-1, 1]) {
        const [x, z] = toWorld(b.f, side * (BRIDGE.width / 2 + 0.12), -k * b.len + (k ? -0.25 : 0.25));
        posts.as('bark').add(new THREE.CylinderGeometry(0.13, 0.16, 2.6, 7).translate(0, 0.1, 0), '#5a4430', x, y - 1.2, z);
        posts.as('plain').add(new THREE.CylinderGeometry(0.17, 0.17, 0.16, 7), '#9a8458', x, y + BRIDGE.rail, z);
      }
    }
    // On a gust bridge, the rail on the downwind side has snapped: its ends dangle from the posts.
    if (b.gust) {
      const side = -b.gust.from;
      for (const [k, y] of [[0, b.y0], [1, b.y1]]) {
        const [x, z] = toWorld(b.f, side * (BRIDGE.width / 2 + 0.12), -k * b.len + (k ? -0.6 : 0.6));
        posts.as('plain').add(new THREE.CylinderGeometry(0.025, 0.025, 1.4, 4).translate(0, -0.7, 0), '#9a8458', x, y + BRIDGE.rail, z);
      }
    }
    // Leaves, for a gust's warning.
    const leaves = [];
    if (b.gust) {
      const leafMat = new THREE.SpriteMaterial({ map: softDot('rgba(120,170,70,1)', 'rgba(80,120,40,0)'), depthWrite: false });
      for (let i = 0; i < 26; i++) {
        const s = new THREE.Sprite(leafMat);
        s.scale.setScalar(0.22 + (i % 3) * 0.06);
        s.userData = { k: (i + 0.5) / 26, lag: (i * 0.37) % 1, up: (i * 0.61) % 1 };
        s.visible = false;
        scene.add(s);
        leaves.push(s);
      }
    }
    return { b, planks, ropes, hangers, leaves };
  });

  // Snapped bridges: on end, then toppling across; an old axe in the post.
  const snaps = course.snaps.map((s) => {
    const hinge = new THREE.Group(), tip = new THREE.Group();
    const [hx, hz] = toWorld(s.f, 0, 0);
    hinge.position.set(hx, s.y, hz);
    hinge.rotation.y = s.f.yaw;
    hinge.add(tip);
    const pb = new Batch().as('planks');
    s.planks.forEach((p, i) => pb.add(new THREE.BoxGeometry(BRIDGE.width - 0.02 * (i % 2), BRIDGE.thick, BRIDGE.plank).translate(0, -BRIDGE.thick / 2, p.zc), colors[i % 3]));
    pb.as('plain');
    for (const side of [-1, 1]) pb.add(new THREE.BoxGeometry(0.05, 0.05, s.len).translate(side * (BRIDGE.width / 2 + 0.03), 0.02, -s.len / 2), '#9a8458');
    tip.add(pb.mesh({}, 'snapped bridge'));
    scene.add(hinge);
    // The post, the axe stuck in its top, and the rope from it to the bridge's top.
    posts.as('bark').add(new THREE.CylinderGeometry(0.16, 0.19, 3.4, 7).translate(0, -0.3, 0), '#5a4430', s.post.x, s.y, s.post.z);
    const axe = new THREE.Group();
    axe.add(new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.7, 6).rotateZ(1.2), mat('#6e5232')));
    axe.add(new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.26, 0.22).translate(0.24, 0.12, 0), mat('#8d8e92', { metalness: 0.6, roughness: 0.4 })));
    axe.position.set(s.post.x, s.y + 1.42, s.post.z);
    axe.rotation.y = s.f.yaw;
    scene.add(axe);
    const tie = new THREE.Mesh(ropeGeo, rope);
    scene.add(tie);
    return { s, tip, tie, axe };
  });
  scene.add(posts.mesh({}, 'bridge posts'));

  const put = (mesh, i, f, lx, y, lz, yaw = 0, pitch = 0, len = 1) => {
    const [x, z] = toWorld(f, lx, lz);
    e.set(pitch, f.yaw + yaw, 0, 'YXZ');
    m4.compose(v.set(x, y, z), q.setFromEuler(e), len === 1 ? one : sc.set(1, len, 1));
    mesh.setMatrixAt(i, m4);
  };

  return {
    update(t, sim) {
      for (const { b, planks, ropes, hangers, leaves } of bridges) {
        const n = b.planks.length, step = b.len / n;
        b.planks.forEach((p, i) => {
          const gone = p.solid.off;
          put(planks, i, b.f, p.x, gone ? -999 : p.y, p.zc, (p.rotten && p.state === 'shake' ? Math.sin(t * 60) * 0.04 : 0));
          // Rails: a rope segment from this plank's rail to the next one's, both sides.
          const nx = b.planks[i + 1] ?? p;
          for (let si = 0; si < 2; si++) {
            const side = si ? 1 : -1, j = i * 2 + si, has = !(b.gust && side === -b.gust.from);
            const ya = p.y + BRIDGE.rail, yb = nx.y + BRIDGE.rail, dy = yb - ya;
            const [x, z] = toWorld(b.f, (p.x + nx.x) / 2 + side * (BRIDGE.width / 2 + 0.03), (p.zc + nx.zc) / 2);
            e.set(-Math.atan2(dy, step), b.f.yaw, 0, 'YXZ');
            m4.compose(v.set(x, has && nx !== p ? (ya + yb) / 2 : -999, z), q.setFromEuler(e), sc.set(1, 1, step + 0.02));
            ropes.setMatrixAt(j, m4);
            // Hangers down to the planks, every other plank.
            put(hangers, j, b.f, p.x + side * (BRIDGE.width / 2 + 0.03), has && i % 2 === 0 ? p.y : -999, p.zc, 0, 0, BRIDGE.rail);
          }
        });
        planks.instanceMatrix.needsUpdate = ropes.instanceMatrix.needsUpdate = hangers.instanceMatrix.needsUpdate = true;
        // A gust's leaves stream across, from the side the wind comes from.
        if (b.gust?.now) {
          const { warn, blow } = b.gust.now, on = warn > 0;
          for (const s of leaves) {
            s.visible = on;
            if (!on) continue;
            const { k, lag, up } = s.userData, u = ((warn + blow * 0.5) * 1.6 + lag) % 1;
            const lx = b.gust.from * (5 - u * 10), y = b.y0 + (b.y1 - b.y0) * k + 0.3 + up * 1.8 + Math.sin(t * 5 + k * 9) * 0.2;
            const [x, z] = toWorld(b.f, lx, -k * b.len);
            s.position.set(x, y, z);
          }
        }
      }
      for (const { s, tip, tie } of snaps) {
        const k = toppled(s);
        tip.rotation.x = (Math.PI / 2) * (1 - k) + (k >= 1 ? Math.max(0, 0.05 * Math.sin((s.cut - 1.5) * 18) * Math.exp(-(s.cut - 1.5) * 5)) : 0);
        // (the rope holds it up until it's cut)
        tie.visible = s.cut === null;
        if (tie.visible) {
          const top = new THREE.Vector3(0, 0, -s.len).applyEuler(new THREE.Euler(Math.PI / 2, 0, 0)).applyEuler(new THREE.Euler(0, s.f.yaw, 0)).add(tip.parent.position);
          const from = new THREE.Vector3(s.post.x, s.y + 1.5, s.post.z), d = top.clone().sub(from);
          tie.position.copy(from).addScaledVector(d, 0.5);
          tie.scale.set(1, 1, d.length());
          tie.lookAt(top);
        }
      }
    },
  };
}
