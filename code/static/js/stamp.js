// Sign-in hero: a date stamp drawn in real time with WebGL. No libraries.
// The page is complete without it: no WebGL means no canvas, and sign-in is never blocked.
(() => {
  const canvas = document.querySelector("[data-stamp]");
  const gl = canvas && canvas.getContext("webgl", { alpha: true, antialias: true });
  if (!gl) { if (canvas) canvas.hidden = true; return; }
  const stage = canvas.parentElement;
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;

  // ---- geometry: one lathe. Each part is smooth inside and hard-edged against its neighbours.
  const INK = 0, RUBBER = 1, LACQUER = 2, WOOD = 3, BRASS = 4;
  const curve = (pts, steps) => { // Catmull-Rom through [radius, height] points
    const out = [];
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[Math.max(i - 1, 0)], b = pts[i], c = pts[i + 1], d = pts[Math.min(i + 2, pts.length - 1)];
      for (let s = 0; s < steps; s++) {
        const t = s / steps;
        out.push([0, 1].map((k) => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t)));
      }
    }
    return out.concat([pts[pts.length - 1]]);
  };
  const parts = [
    [INK, [[0, 0], [0.6, 0]]],
    [RUBBER, [[0.6, 0], [0.62, 0.02], [0.62, 0.1]]],
    [LACQUER, [[0.62, 0.1], [0.67, 0.1]]],
    [LACQUER, [[0.67, 0.1], [0.67, 0.32]]],
    [LACQUER, [[0.67, 0.32], [0.64, 0.37]]],
    [WOOD, curve([[0.64, 0.37], [0.5, 0.42], [0.3, 0.53], [0.22, 0.62]], 5)],
    [BRASS, [[0.22, 0.62], [0.27, 0.62]]],
    [BRASS, curve([[0.27, 0.62], [0.285, 0.68], [0.27, 0.74]], 4)],
    [BRASS, [[0.27, 0.74], [0.2, 0.74]]],
    [WOOD, curve([[0.2, 0.74], [0.17, 0.86], [0.16, 1], [0.19, 1.12], [0.3, 1.26], [0.4, 1.42], [0.44, 1.58], [0.42, 1.74], [0.34, 1.88], [0.2, 1.98], [0, 2.02]], 6)],
  ];
  const AROUND = 96, verts = [], index = [];
  for (const [material, profile] of parts) {
    const first = verts.length / 7;
    profile.forEach(([r, y], j) => {
      const prev = profile[Math.max(j - 1, 0)], next = profile[Math.min(j + 1, profile.length - 1)];
      const dr = next[0] - prev[0], dy = next[1] - prev[1], len = Math.hypot(dr, dy) || 1;
      for (let i = 0; i <= AROUND; i++) {
        const a = (i / AROUND) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
        verts.push(r * c, y, r * s, (dy / len) * c, -dr / len, (dy / len) * s, material);
      }
    });
    for (let j = 0; j < profile.length - 1; j++) for (let i = 0; i < AROUND; i++) {
      const p = first + j * (AROUND + 1) + i, q = p + AROUND + 1;
      index.push(p, q, p + 1, p + 1, q, q + 1);
    }
  }

  // ---- shaders
  const program = (vs, fs) => {
    const p = gl.createProgram();
    for (const [type, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
      const s = gl.createShader(type);
      gl.shaderSource(s, src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
      gl.attachShader(p, s);
    }
    gl.linkProgram(p);
    return p;
  };
  let body, floor;
  try {
    body = program(
      `attribute vec3 p, n; attribute float m; uniform mat4 uVP, uModel; varying vec3 vN, vW, vO; varying float vM;
       void main() { vec4 w = uModel * vec4(p, 1.); vO = p; vM = m; vW = w.xyz; vN = mat3(uModel) * n; gl_Position = uVP * w; }`,
      `precision highp float; varying vec3 vN, vW, vO; varying float vM; uniform vec3 uEye; uniform float uSweep;
       vec3 studio(vec3 r, float rough) { // a white room, one soft box as key, one strip as rim
         vec3 c = mix(vec3(.08, .08, .1), vec3(.5, .51, .56), smoothstep(-.4, .9, r.y));
         float key = smoothstep(.5 - rough * .35, .92, dot(r, normalize(vec3(-.6 + uSweep, .62, .5))));
         float rim = smoothstep(.72 - rough * .3, .97, dot(r, normalize(vec3(.82, .22, -.5))));
         return c + vec3(3.4) * key * (1. - rough * .55) + vec3(1.5, 1.55, 1.8) * rim * (1. - rough * .6);
       }
       void main() {
         vec3 N = normalize(vN), V = normalize(uEye - vW), albedo; float rough = .3, metal = 0.;
         if (vM < .5) { albedo = vec3(.2, .15, .55); rough = .55; }
         else if (vM < 1.5) { albedo = vec3(.1, .085, .22); rough = .8; }
         else if (vM < 2.5) { albedo = vec3(.012, .012, .016); rough = .14; }
         else if (vM < 3.5) { // turned maple: rings along the axis, a little figure around it
           float rings = sin(vO.y * 85. + sin(vO.y * 11.) * 2.2) * .5 + .5, figure = sin(atan(vO.z, vO.x) * 4. + vO.y * 7.) * .5 + .5;
           albedo = mix(vec3(.33, .15, .05), vec3(.66, .38, .15), rings * .45 + figure * .3 + .15); rough = .22;
         } else { albedo = vec3(.98, .74, .33); rough = .2; metal = 1.; }
         float key = max(dot(N, normalize(vec3(-.5, .8, .6))), 0.);
         vec3 f0 = mix(vec3(.05), albedo, metal);
         vec3 fresnel = f0 + (1. - f0) * pow(1. - max(dot(N, V), 0.), 5.) * (1. - rough * .6);
         vec3 color = albedo * (1. - metal) * (key * .95 + vec3(.22, .23, .27) * (N.y * .35 + .65)) + studio(reflect(-V, N), rough) * fresnel;
         color *= mix(.7, 1., smoothstep(0., .3, vO.y));
         color = 1. - exp(-color * 1.55);
         gl_FragColor = vec4(pow(color, vec3(1. / 2.2)), 1.);
       }`);
    floor = program(
      `attribute vec2 q; uniform mat4 uVP; uniform vec3 uAt; varying vec2 vQ; void main() { vQ = q; gl_Position = uVP * vec4(uAt.x + q.x * 2.2, 0., uAt.z + q.y * 2.2, 1.); }`,
      `precision mediump float; varying vec2 vQ; uniform float uLift;
       void main() { float a = .62 / (1. + uLift * 2.4) * exp(-dot(vQ, vQ) * 13. / (1. + min(uLift, .6) * 3.)) * smoothstep(.8, .35, length(vQ)); gl_FragColor = vec4(vec3(.05, .05, .1) * a, a); }`);
  } catch (error) { canvas.hidden = true; return; }

  const bodyBuffer = gl.createBuffer(), indexBuffer = gl.createBuffer(), floorBuffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, bodyBuffer); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(verts), gl.STATIC_DRAW);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, indexBuffer); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(index), gl.STATIC_DRAW);
  gl.bindBuffer(gl.ARRAY_BUFFER, floorBuffer); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const at = (p, name) => gl.getAttribLocation(p, name), un = (p, name) => gl.getUniformLocation(p, name);

  // ---- column-major 4x4 matrices
  const mat = (fill) => { const o = new Float32Array(16); o[0] = o[5] = o[10] = o[15] = 1; fill(o); return o; };
  const mul = (a, b) => { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) o[c * 4 + r] += a[k * 4 + r] * b[c * 4 + k]; return o; };
  const move = (x, y, z) => mat((o) => { o[12] = x; o[13] = y; o[14] = z; });
  const size = (x, y, z) => mat((o) => { o[0] = x; o[5] = y; o[10] = z; });
  const turnX = (a) => mat((o) => { o[5] = o[10] = Math.cos(a); o[6] = Math.sin(a); o[9] = -o[6]; });
  const turnY = (a) => mat((o) => { o[0] = o[10] = Math.cos(a); o[8] = Math.sin(a); o[2] = -o[8]; });
  const turnZ = (a) => mat((o) => { o[0] = o[5] = Math.cos(a); o[1] = Math.sin(a); o[4] = -o[1]; });
  const FOV = 0.44, DISTANCE = 8, ELEVATION = 0.36, LOOK_AT = 1.15;
  const far = DISTANCE * 2, near = 1;
  const projection = mat((o) => { const f = 1 / Math.tan(FOV / 2); o[0] = o[5] = f; o[10] = (far + near) / (near - far); o[11] = -1; o[14] = 2 * far * near / (near - far); o[15] = 0; });
  const viewProjection = mul(projection, mul(move(0, 0, -DISTANCE), mul(turnX(ELEVATION), move(0, -LOOK_AT, 0))));
  const eye = [0, LOOK_AT + DISTANCE * Math.sin(ELEVATION), DISTANCE * Math.cos(ELEVATION)];

  // The imprint and burst are plain elements lying on the same floor: tell CSS where the floor point is.
  const place = (x) => {
    const w = viewProjection[3] * x + viewProjection[15];
    stage.style.setProperty("--fx", `${((viewProjection[0] * x + viewProjection[12]) / w * 0.5 + 0.5) * 100}%`);
    stage.style.setProperty("--fy", `${(0.5 - (viewProjection[1] * x + viewProjection[13]) / w * 0.5) * 100}%`);
  };
  place(0);
  stage.style.setProperty("--fd", `${1.24 / (2 * DISTANCE * Math.tan(FOV / 2)) * 100}%`);
  stage.style.setProperty("--fs", Math.sin(ELEVATION + 0.04).toFixed(3));

  // ---- motion state
  const pose = { lift: still || document.hidden ? 0.26 : 2.9, speed: 0, yaw: 0.7, x: 0, tiltX: 0, tiltZ: 0, squash: 1 };
  const pointer = { x: 0, y: 0 };
  let armed = false, pressedAt = 0, started = 0, last = 0, frame = 0;

  const draw = (now) => {
    const width = Math.round(canvas.clientWidth * Math.min(devicePixelRatio, 2)), height = Math.round(canvas.clientHeight * Math.min(devicePixelRatio, 2));
    if (canvas.width !== width || canvas.height !== height) { canvas.width = width; canvas.height = height; }
    gl.viewport(0, 0, width, height);
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

    gl.useProgram(floor); gl.disable(gl.DEPTH_TEST);
    gl.bindBuffer(gl.ARRAY_BUFFER, floorBuffer);
    gl.enableVertexAttribArray(at(floor, "q")); gl.vertexAttribPointer(at(floor, "q"), 2, gl.FLOAT, false, 0, 0);
    gl.uniformMatrix4fv(un(floor, "uVP"), false, viewProjection);
    gl.uniform3f(un(floor, "uAt"), pose.x, 0, 0); gl.uniform1f(un(floor, "uLift"), pose.lift);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

    const wide = 1 + (1 - pose.squash) * 0.6;
    const model = mul(move(pose.x, pose.lift, 0), mul(turnZ(pose.tiltZ), mul(turnX(pose.tiltX), mul(turnY(pose.yaw), size(wide, pose.squash, wide)))));
    gl.useProgram(body); gl.enable(gl.DEPTH_TEST);
    gl.bindBuffer(gl.ARRAY_BUFFER, bodyBuffer); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, indexBuffer);
    [["p", 3, 0], ["n", 3, 12], ["m", 1, 24]].forEach(([name, count, offset]) => { gl.enableVertexAttribArray(at(body, name)); gl.vertexAttribPointer(at(body, name), count, gl.FLOAT, false, 28, offset); });
    gl.uniformMatrix4fv(un(body, "uVP"), false, viewProjection); gl.uniformMatrix4fv(un(body, "uModel"), false, model);
    gl.uniform3fv(un(body, "uEye"), eye);
    gl.uniform1f(un(body, "uSweep"), still ? 0 : -1.5 * Math.pow(1 - Math.min((now - started) / 1700, 1), 3)); // one light sweep on arrival
    gl.drawElements(gl.TRIANGLES, index.length, gl.UNSIGNED_SHORT, 0);
  };

  const ease = (t) => t * t * (3 - 2 * t);
  const tick = (now) => {
    started ||= now;
    const dt = Math.min((now - (last || now)) / 1000, 0.05), follow = 1 - Math.exp(-dt * 7);
    last = now;
    if (pressedAt) { // anticipation, slam, squash, lift away: about half a second, then the form goes
      const t = now - pressedAt;
      if (t < 120) pose.lift += (0.8 - pose.lift) * (1 - Math.exp(-dt * 30));
      else if (t < 200) pose.lift = 0.8 * (1 - Math.pow((t - 120) / 80, 3));
      else if (t < 320) { pose.lift = 0; pose.squash = 1 - 0.16 * Math.exp(-(t - 200) / 34) * Math.cos((t - 200) / 17); stage.classList.add("is-stamped"); }
      else { const out = ease(Math.min((t - 320) / 190, 1)); pose.squash = 1; pose.lift = 0.8 * out; pose.x = 0.6 * out; pose.tiltZ = -0.3 * out; }
      pose.tiltX += (0 - pose.tiltX) * follow;
    } else {
      const rest = 0.26 + 0.045 * Math.sin(now / 760) + (armed ? 0.22 : 0);
      pose.speed += ((rest - pose.lift) * 70 - pose.speed * 11) * dt; // soft spring: drops in, settles, then floats
      pose.lift += pose.speed * dt;
      pose.tiltX += ((armed ? -0.1 : 0) + pointer.y * 0.22 - pose.tiltX) * follow;
      pose.tiltZ += (-pointer.x * 0.1 - pose.tiltZ) * follow;
      pose.yaw += dt * 0.22 + (pointer.x * 0.9 - (pose.aim || 0)) * follow;
      pose.aim = (pose.aim || 0) + (pointer.x * 0.9 - (pose.aim || 0)) * follow;
    }
    draw(now);
    frame = document.hidden ? 0 : requestAnimationFrame(tick);
  };

  if (still) { draw(0); return; }
  addEventListener("pointermove", (event) => { pointer.x = event.clientX / innerWidth - 0.5; pointer.y = event.clientY / innerHeight - 0.5; }, { passive: true });
  document.addEventListener("visibilitychange", () => { if (!document.hidden && !frame) { last = 0; frame = requestAnimationFrame(tick); } });
  frame = requestAnimationFrame(tick);

  const form = document.querySelector("[data-signin]"), button = form && form.querySelector("[type=submit]");
  if (!form) return;
  for (const [on, off] of [["pointerenter", "pointerleave"], ["focus", "blur"]]) {
    button.addEventListener(on, () => { armed = true; });
    button.addEventListener(off, () => { armed = false; });
  }
  form.addEventListener("submit", (event) => { // stamp first, then send; form.submit() does not re-enter this handler
    if (pressedAt || !form.username.value || !form.password.value) return;
    event.preventDefault();
    pressedAt = performance.now();
    setTimeout(() => form.submit(), 520);
  });
})();
