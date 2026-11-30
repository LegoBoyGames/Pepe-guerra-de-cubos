(async () => {
    const $ = id => document.getElementById(id);
    const t = window.i18n.t;
    let settingsPaused = false;
    // User preferences; the English UI labels are translated by i18n.js.
    const defaults = { musicVolume: 35, effectsVolume: 65, sensitivity: 50,
        moveSpeed: 9, autoJump: true, aimAssist: true, particles: true,
        mute: false, quality: 'medium' };
    const preferences = { ...defaults };
    try {
        const saved = JSON.parse(localStorage.getItem('pepe.settings') || '{}');
        for (const key of Object.keys(defaults)) {
            if (typeof saved[key] === typeof defaults[key]) preferences[key] = saved[key];
        }
    } catch {}
    for (const key of Object.keys(defaults)) {
        const input = $(key);
        if (input.type === 'checkbox') input.checked = preferences[key];
        else {
            input.value = preferences[key];
            preferences[key] = input.type === 'range' ? Number(input.value) : input.value;
        }
        const output = $(key + 'Value');
        if (output) output.textContent = input.value;
        input.addEventListener('input', () => {
            preferences[key] = input.type === 'checkbox' ? input.checked : input.type === 'range' ? Number(input.value) : input.value;
            if (output) output.textContent = input.value;
            try { localStorage.setItem('pepe.settings', JSON.stringify(preferences)); } catch {}
            applyPreferences();
        });
    }

    $('full').onclick = async () => { try {
        if (document.fullscreenElement || document.webkitFullscreenElement) {
            await (document.exitFullscreen || document.webkitExitFullscreen).call(document);
        }
        else {
            const f = $('game').requestFullscreen || $('game').webkitRequestFullscreen;
            if (!f)
                throw Error();
            await f.call($('game'));
        }
    }
    catch (e) {
        alert(t('fullError'));
    } };
    document.addEventListener('fullscreenchange', () => { $('full').textContent = document.fullscreenElement ? t('exitFull') : t('full'); });
    let T;
    try {
        T = await import('https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js');
    }
    catch (e) {
        $('note').textContent = t('loadError');
        throw e;
    }
    const R = new T.WebGLRenderer({ canvas: $('view'), antialias: true });
    R.setPixelRatio(Math.min(devicePixelRatio, {low: 1, medium: 1.5, high: 2}[preferences.quality] || 1.5));
    R.toneMapping = T.ACESFilmicToneMapping;
    let S, C, W, weapon, side, playing = false, hp, wave, kills, x, z, y, vy, yaw, pitch, cd, units = [], walls = [], keys = {}, joy = [0, 0], jump = false, fire = false;
    const mats = {}, colors = { stone: 0x8c7965, brick: 0x77716a, metal: 0x91a8bb, panel: 0x405b73, lava: 0xff8425, cyan: 0x43dfff, soil: 0x78654c, gold: 0xd6ab48, obsidian: 0x37333f, diamond: 0x55cddc };

    // Procedural textures and shared materials
    function getMaterial(k) { if (mats[k])
        return mats[k]; let c = document.createElement('canvas'); c.width = c.height = 128; let g = c.getContext('2d'), d = g.createImageData(128, 128), col = colors[k]; for (let i = 0; i < 16384; i++) {
        let f = .72 + Math.random() * .5;
        for (let j = 0; j < 3; j++)
            d.data[i * 4 + j] = ((col >> (16 - j * 8)) & 255) * f;
        d.data[i * 4 + 3] = 255;
    } g.putImageData(d, 0, 0); g.strokeStyle = '#171a2255'; g.lineWidth = 2; if (k === 'brick') {
        for (let j = 0; j < 4; j++)
            for (let i = -1; i < 3; i++)
                g.strokeRect(i * 64 + j % 2 * 32, j * 32, 64, 32);
    }
    else if (k === 'metal' || k === 'panel') {
        g.strokeRect(4, 4, 120, 120);
        for (let a of [10, 118])
            for (let b of [10, 118]) {
                g.fillStyle = '#253442';
                g.fillRect(a - 2, b - 2, 5, 5);
            }
    }
    else
        for (let i = 0; i < 20; i++) {
            let a = Math.random() * 128, b = Math.random() * 128;
            g.beginPath();
            g.moveTo(a, b);
            g.lineTo(a + 9, b + 5);
            g.lineTo(a + 3, b + 15);
            g.stroke();
        } let t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return mats[k] = new T.MeshStandardMaterial({ map: t, bumpMap: t, bumpScale: .09, roughness: k === 'metal' ? .4 : .9, metalness: k === 'metal' ? .5 : 0, emissive: k === 'lava' ? 0xff4200 : k === 'cyan' ? 0x20bbee : 0, emissiveIntensity: 1 }); }
    function createCube(p, k, a, b, c, w, h, d) { let m = new T.Mesh(new T.BoxGeometry(w, h, d), getMaterial(k)); m.position.set(a, b, c); p.add(m); return m; }
    function addLighting(s) { s.add(new T.HemisphereLight(0xe3f2ff, 0x66503b, 2)); let l = new T.DirectionalLight(0xffe3ba, 3); l.position.set(30, 60, 20); s.add(l); }

    // Military robot armor: pixel camouflage and articulated tactical equipment.
    const robotMaterials = {};
    const robotGeometry = new T.BoxGeometry(1, 1, 1);
    function robotPart(parent, material, x, y, z, width, height, depth) {
        if (!robotMaterials[material]) {
            const palette = { armor: 0x596139, rubber: 0x252728, steel: 0x777572, vest: 0x514735, strap: 0x75654a, light: 0x24eaff };
            const options = { color: palette[material], roughness: .82, metalness: material === 'steel' ? .45 : .08 };
            if (material === 'armor') {
                const canvas = document.createElement('canvas');
                canvas.width = canvas.height = 16;
                const ctx = canvas.getContext('2d');
                const shades = ['#454e2c','#62683b','#77794a','#858057','#515b32'];
                for (let row = 0; row < 8; row++) {
                    for (let col = 0; col < 8; col++) {
                        ctx.fillStyle = shades[(row * 13 + col * 7 + (row ^ col)) % shades.length];
                        ctx.fillRect(col * 2, row * 2, 2, 2);
                    }
                }
                const texture = new T.CanvasTexture(canvas);
                texture.colorSpace = T.SRGBColorSpace;
                texture.magFilter = T.NearestFilter;
                options.map = texture;
                options.color = 0xffffff;
            }
            if (material === 'light') {
                options.emissive = 0x00dfff;
                options.emissiveIntensity = 2.5;
            }
            robotMaterials[material] = new T.MeshStandardMaterial(options);
        }
        const mesh = new T.Mesh(robotGeometry, robotMaterials[material]);
        mesh.position.set(x, y, z);
        mesh.scale.set(width, height, depth);
        parent.add(mesh);
        return mesh;
    }

    function createMilitaryRobot() {
        const root = new T.Group(), body = new T.Group();
        root.add(body);
        const arms = [], legs = [];
        const part = (k,x,y,z,w,h,d) => robotPart(body,k,x,y,z,w,h,d);
        part('rubber',0,1.25,0,.76,.9,.48);
        part('rubber',0,1.78,0,.28,.23,.28);
        part('steel',0,2.04,0,.68,.47,.57);
        part('rubber',0,2.13,.29,.65,.19,.05);
        part('armor',0,2.31,-.02,.81,.23,.72);
        part('armor',0,2.22,.33,.85,.13,.12);
        part('rubber',0,2.34,.39,.19,.19,.08);
        part('steel',0,2.34,.435,.11,.10,.02);
        part('steel',0,1.98,.32,.39,.19,.09);
        part('vest',0,1.29,.26,.72,.65,.13);
        part('rubber',0,.96,.02,.83,.15,.56);
        part('armor',0,.85,.22,.43,.17,.17);
        for (const sign of [-1,1]) {
            part('light',sign*.17,2.13,.325,.15,.065,.025);
            part('armor',sign*.39,2.12,-.02,.13,.37,.59);
            part('steel',sign*.27,1.99,.33,.12,.18,.09);
            part('strap',sign*.25,1.58,.29,.13,.27,.11);
            part('vest',sign*.35,.96,.29,.17,.23,.18);
            const shoulder = new T.Group();
            shoulder.position.set(sign*.56,1.65,0); body.add(shoulder);
            robotPart(shoulder,'rubber',0,-.19,0,.32,.4,.35);
            robotPart(shoulder,'armor',0,-.07,0,.46,.25,.48);
            robotPart(shoulder,'rubber',0,.065,0,.25,.055,.23);
            robotPart(shoulder,'light',0,.098,0,.15,.025,.12);
            const elbow = new T.Group(); elbow.position.y=-.4; shoulder.add(elbow);
            robotPart(elbow,'rubber',0,-.18,0,.30,.36,.32);
            robotPart(elbow,'steel',0,-.13,.02,.34,.21,.37);
            robotPart(elbow,'rubber',0,-.34,0,.31,.16,.34);
            arms.push({shoulder,elbow});
            const hip = new T.Group(); hip.position.set(sign*.23,.8,0); body.add(hip);
            robotPart(hip,'rubber',0,-.2,0,.36,.4,.38);
            robotPart(hip,'armor',0,-.12,.02,.42,.29,.44);
            const knee = new T.Group(); knee.position.y=-.4; hip.add(knee);
            robotPart(knee,'rubber',0,-.18,0,.35,.38,.37);
            robotPart(knee,'rubber',0,0,.22,.35,.19,.12);
            robotPart(knee,'armor',0,-.17,0,.39,.19,.42);
            robotPart(knee,'rubber',0,-.33,.07,.40,.14,.52);
            legs.push({hip,knee});
        }
        for (const x of [-.23,0,.23]) {
            part('strap',x,1.28,.37,.19,.28,.14);
            part('vest',x,1.39,.45,.20,.10,.045);
        }
        const hand = arms[1].elbow;
        robotPart(hand,'rubber',0,-.22,.28,.28,.28,.7);
        robotPart(hand,'light',0,-.10,.28,.12,.08,.6);
        robotPart(hand,'steel',0,-.22,.60,.31,.31,.06);
        root.userData.rig = {body,arms,legs,faction:'ai',phase:0,stride:0,muzzle:hand};
        return root;
    }

    // Moss-covered stone golem, built from shared voxel geometry.
    const golemMaterials = {};
    function golemPart(parent, kind, x, y, z, w, h, d) {
        if (!golemMaterials[kind]) {
            const palette = { stone: 0x77736e, dark: 0x383735, moss: 0x566633, eye: 0xff1605 };
            const options = { color: palette[kind], roughness: .96 };
            if (kind === 'eye') Object.assign(options, { emissive: 0xff1000, emissiveIntensity: 3 });
            else {
                const canvas = document.createElement('canvas');
                canvas.width = canvas.height = 64;
                const ctx = canvas.getContext('2d');
                const shades = kind === 'moss' ? ['#53632e','#68783b','#414e28','#788346'] : kind === 'dark' ? ['#333230','#45423e','#292827'] : ['#77736e','#827d76','#696661','#8a857e'];
                for (let row=0; row<8; row++) for(let col=0; col<8; col++) {
                    ctx.fillStyle = shades[(row*13+col*7+(row^col))%shades.length];
                    ctx.fillRect(col*8,row*8,8,8);
                }
                ctx.strokeStyle = '#22222255';
                for(let i=0;i<8;i++){const a=(i*23)%64,b=(i*17)%64;ctx.beginPath();ctx.moveTo(a,b);ctx.lineTo(a+3,b+4);ctx.lineTo(a+1,b+7);ctx.stroke();}
                const texture = new T.CanvasTexture(canvas);
                texture.colorSpace = T.SRGBColorSpace;
                texture.magFilter = T.NearestFilter;
                Object.assign(options,{color:0xffffff,map:texture,bumpMap:texture,bumpScale:.025});
            }
            golemMaterials[kind] = new T.MeshStandardMaterial(options);
        }
        const mesh = new T.Mesh(robotGeometry,golemMaterials[kind]);
        mesh.position.set(x,y,z); mesh.scale.set(w,h,d); parent.add(mesh);
        return mesh;
    }
    function createStoneGolem() {
        const root = new T.Group(), body = new T.Group();
        root.add(body);
        const arms=[], legs=[];
        const p=(...args)=>golemPart(body,...args);
        // Layered chest, waist, recessed face and irregular brow.
        p('dark',0,1.28,0,.94,.84,.58);
        p('stone',0,1.46,.30,.82,.40,.19);
        p('moss',-.34,1.45,.40,.20,.32,.07);
        p('moss',.35,1.39,.40,.18,.27,.08);
        p('stone',0,1.05,.25,.52,.20,.18);
        p('dark',0,.85,0,.62,.28,.48);
        p('stone',0,.81,.27,.32,.34,.16);
        p('dark',0,2.03,0,.70,.62,.61);
        p('stone',0,2.34,0,.73,.18,.66);
        p('stone',0,2.43,.10,.23,.20,.47);
        p('moss',-.27,2.30,.18,.20,.20,.36);
        p('stone',0,2.19,.33,.76,.12,.13);
        p('dark',0,1.94,.32,.45,.20,.07);
        for(const sign of [-1,1]) {
            p('eye',sign*.19,2.08,.35,.18,.085,.035);
            p('stone',sign*.25,1.96,.36,.15,.23,.13);
            p('stone',sign*.39,1.24,.24,.19,.27,.21);
            p('moss',sign*.29,.85,.16,.22,.19,.28);
            const shoulder=new T.Group(); shoulder.position.set(sign*.65,1.67,0); body.add(shoulder);
            const a=(...args)=>golemPart(shoulder,...args);
            a('dark',0,-.22,0,.38,.44,.42);
            a('moss',sign*.04,.01,0,.53,.32,.52);
            a('stone',0,-.07,.27,.48,.31,.15);
            a('stone',sign*.12,.19,-.10,.16,.25,.20);
            const elbow=new T.Group(); elbow.position.y=-.43; shoulder.add(elbow);
            const e=(...args)=>golemPart(elbow,...args);
            e('dark',0,-.18,0,.36,.37,.39);
            e('stone',0,-.12,.08,.48,.29,.45);
            e('moss',sign*.17,-.14,.25,.16,.21,.10);
            e('dark',0,-.36,0,.39,.22,.38);
            for(let i=-1;i<=1;i++) e('stone',i*.13,-.37,.19,.12,.18,.12);
            arms.push({shoulder,elbow});
            const hip=new T.Group(); hip.position.set(sign*.27,.80,0); body.add(hip);
            const l=(...args)=>golemPart(hip,...args);
            l('dark',0,-.18,0,.39,.39,.40);
            l('moss',0,-.12,.03,.46,.27,.47);
            l('stone',sign*.12,-.13,.27,.18,.17,.07);
            const knee=new T.Group(); knee.position.y=-.40; hip.add(knee);
            const k=(...args)=>golemPart(knee,...args);
            k('dark',0,-.17,0,.39,.34,.42);
            k('moss',0,-.15,.02,.45,.25,.46);
            k('stone',0,-.04,.26,.38,.21,.15);
            k('stone',0,-.32,.09,.49,.16,.58);
            k('stone',sign*.14,-.27,.30,.19,.12,.18);
            legs.push({hip,knee});
        }
        root.userData.rig={body,arms,legs,faction:'rock',phase:0,stride:0,muzzle:arms[1].elbow};
        return root;
    }
    function createCharacter(faction) {
        return faction === 'ai' ? createMilitaryRobot() : createStoneGolem();
    }

    // Distance-driven military march, blended with a timed attack pose.
    const ATTACK_DURATION = .64;
    const ATTACK_IMPACT = .32;
    function animateCharacter(unit, dt, distance) {
        const rig = unit.g.userData.rig;
        const moving = Math.min(1, distance / Math.max(dt * 2.7, .001));
        rig.stride += (moving - rig.stride) * (1 - Math.exp(-dt * 14));
        rig.phase += distance * 7;
        const swing = Math.sin(rig.phase) * .72 * rig.stride;
        rig.body.position.y = Math.abs(Math.sin(rig.phase)) * .065 * rig.stride;
        rig.body.rotation.z = Math.sin(rig.phase) * .035 * rig.stride;
        rig.body.rotation.y = 0;
        for (let i = 0; i < 2; i++) {
            const sign = i === 0 ? 1 : -1;
            rig.legs[i].hip.rotation.x = sign * swing;
            rig.legs[i].knee.rotation.x = Math.max(0, -sign * swing) * .45;
            rig.arms[i].shoulder.rotation.x = -sign * swing * .8;
            rig.arms[i].elbow.rotation.x = -.12;
        }
        if (unit.attackTime != null) {
            const t = unit.attackTime / ATTACK_DURATION;
            const strike = t < .25 ? -t / .25 * .65 : t < .5 ? -.65 + (t - .25) / .25 * 2.25 : 1.6 * Math.max(0, (1 - t) / .5);
            rig.arms[1].shoulder.rotation.x = rig.faction === 'rock' ? -strike : -1.35 + .18 * Math.sin(t * Math.PI * 2);
            rig.arms[1].elbow.rotation.x = rig.faction === 'rock' ? -.35 * Math.sin(t * Math.PI) : -.35;
            rig.arms[0].shoulder.rotation.x = .3 * Math.sin(t * Math.PI);
            rig.body.rotation.y = -.22 * Math.sin(t * Math.PI);
        }
    }
    for (let [id, f] of [['pr', 'rock'], ['pa', 'ai']]) {
        let cv = $(id), r = new T.WebGLRenderer({ canvas: cv, alpha: true, antialias: true }), s = new T.Scene(), c = new T.PerspectiveCamera(35, 1, .1, 30);
        r.setSize(220, 220, false);
        c.position.set(3, 2, 6);
        c.lookAt(0, 1.3, 0);
        addLighting(s);
        s.add(createCharacter(f));
        r.render(s, c);
    }
    $('note').textContent = t('ready');
    function createSkyTexture() { let c = document.createElement('canvas'); c.width = 1024; c.height = 512; let g = c.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 512); gr.addColorStop(0, '#285d99'); gr.addColorStop(.5, '#c3dce9'); gr.addColorStop(1, '#89949b'); g.fillStyle = gr; g.fillRect(0, 0, 1024, 512); for (let i = 0; i < 250; i++) {
        let a = Math.random() * 1024, b = 80 + Math.random() * 150, r = 15 + Math.random() * 45, p = g.createRadialGradient(a, b, 0, a, b, r);
        p.addColorStop(0, '#ffffff55');
        p.addColorStop(1, '#ffffff00');
        g.fillStyle = p;
        g.fillRect(a - r, b - r, r * 2, r * 2);
    } let t = new T.CanvasTexture(c); t.mapping = T.EquirectangularReflectionMapping; t.colorSpace = T.SRGBColorSpace; return t; }

    // Terrain generation and instanced blocks
    function buildWorld() { S = new T.Scene(); S.background = createSkyTexture(); S.fog = new T.Fog(0xb5c9d6, 60, 150); C = new T.PerspectiveCamera(76, 1, .05, 200); C.rotation.order = 'YXZ'; S.add(C); addLighting(S); W = new T.Group(); S.add(W); walls = []; let groups = {}; function b(k, a, c, h = 1, base = 0, solid = true) { let o = { x: a, z: c, h, base, k, hp: hard[k] || 150, max: hard[k] || 150 }; (groups[k] ??= []).push([a, base + h / 2, c, h, o]); if (solid)
        walls.push(o); } for (let i = -30; i < 30; i++)
        for (let j = -30; j < 30; j++)
            b(j > 0 ? 'soil' : 'panel', i * 2 + 1, j * 2 + 1, .5, -.5, false); for (let i = 0; i < 200; i++) {
        let a = Math.round((Math.random() - .5) * 52) * 2, c = Math.round((Math.random() - .5) * 48) * 2;
        if (Math.abs(a) < 7 || Math.abs(c) < 5)
            continue;
        let n = 1 + Math.floor(Math.random() * 4);
        for (let j = 0; j < n; j++)
            b(i % 11 === 0 ? 'diamond' : i % 5 === 0 ? 'obsidian' : c > 0 ? 'stone' : 'metal', a, c, 1, j);
    } for (let s of [-1, 1])
        for (let i = -24; i <= 24; i += 2)
            if (Math.abs(i) > 4)
                for (let j = 0; j < 5; j++)
                    b(s > 0 ? 'brick' : 'panel', i, s * 48, 2, j * 2); for (let i = -5; i <= 5; i++)
        for (let j = -5; j <= 5; j++) {
            let h = 6 - Math.max(Math.abs(i), Math.abs(j));
            for (let k = 0; k < h; k++)
                b(k === h - 1 && h > 4 ? 'lava' : 'stone', 40 + i * 2, 30 + j * 2, 2, k * 2);
        } for (let s of [-1, 1])
        for (let i = 0; i < 6; i++)
            b(["soil", "stone", "brick", "metal", "obsidian", "diamond"][i], (i - 2.5) * 3, s * 18, 2); let dummy = new T.Object3D(); for (let k in groups) {
        let m = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), getMaterial(k), groups[k].length);
        groups[k].forEach(([a, b, c, h, o], i) => { dummy.position.set(a, b, c); dummy.scale.set(2, h, 2); dummy.updateMatrix(); m.setMatrixAt(i, dummy.matrix); o.mesh = m; o.index = i; });
        W.add(m);
    } weapon = new T.Group(); C.add(weapon); if (side === 'rock') {
        createCube(weapon, 'soil', .45, -.5, -.8, .17, .9, .17);
        createCube(weapon, 'stone', .45, -.1, -.8, .65, .4, .4);
        createCube(weapon, 'lava', .45, -.1, -.8, .66, .09, .41);
    }
    else {
        createCube(weapon, 'metal', .45, -.35, -.7, .28, .28, .9);
        createCube(weapon, 'cyan', .45, -.17, -.7, .15, .1, .85);
    } resizeRenderer(); }

    // Collision and movement
    function isBlocked(a, b, f = 0) { return walls.some(o => f < o.base + o.h - .03 && f + 1.5 > o.base && Math.abs(a - o.x) < 1.28 && Math.abs(b - o.z) < 1.28); }
    function getGroundHeight(a, b, f) { let h = 0; for (let o of walls)
        if (Math.abs(a - o.x) < 1.24 && Math.abs(b - o.z) < 1.24 && o.base + o.h <= f + .12)
            h = Math.max(h, o.base + o.h); return h; }
    function moveWithCollision(p, a, b, f = 0) { if (!isBlocked(p.x + a, p.z, f))
        p.x += a; if (!isBlocked(p.x, p.z + b, f))
        p.z += b; }

    // Camera-facing health indicators. Shared textures avoid per-frame allocations.
    const HEALTH_BAR_WIDTH = 1.65;
    const HEALTH_BAR_HEIGHT = .19;
    const healthBarTextures = new Map();
    function getHealthBarTexture(percent) {
        if (healthBarTextures.has(percent)) return healthBarTextures.get(percent);
        const canvas = document.createElement('canvas');
        canvas.width = 256;
        canvas.height = 32;
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = 'rgba(10, 18, 26, .78)';
        ctx.fillRect(0, 0, 256, 32);
        ctx.strokeStyle = 'rgba(255, 255, 255, .75)';
        ctx.lineWidth = 2;
        ctx.strokeRect(1, 1, 254, 30);
        // Continuous gradient: red (empty), yellow (half), green (full).
        ctx.fillStyle = `hsl(${percent * 1.2}, 85%, 52%)`;
        ctx.fillRect(5, 5, 246 * percent / 100, 22);
        const texture = new T.CanvasTexture(canvas);
        texture.colorSpace = T.SRGBColorSpace;
        healthBarTextures.set(percent, texture);
        return texture;
    }
    function attachHealthBar(unit) {
        const material = new T.SpriteMaterial({
            map: getHealthBarTexture(100), transparent: true,
            opacity: .82, depthTest: true, depthWrite: false, toneMapped: false
        });
        const bar = new T.Sprite(material);
        bar.position.set(0, 3.05, 0);
        bar.scale.set(HEALTH_BAR_WIDTH, HEALTH_BAR_HEIGHT, 1);
        unit.g.add(bar);
        unit.healthBar = bar;
        unit.healthPercent = 100;
    }
    function updateHealthBar(unit) {
        if (!unit.healthBar) return;
        const percent = Math.max(0, Math.min(100, Math.round(unit.hp / unit.maxHp * 100)));
        if (percent !== unit.healthPercent) {
            unit.healthBar.material.map = getHealthBarTexture(percent);
            unit.healthPercent = percent;
        }
        unit.healthBar.visible = unit.hp > 0;
    }
    function removeHealthBar(unit) {
        if (!unit.healthBar) return;
        unit.healthBar.removeFromParent();
        unit.healthBar.material.dispose();
        unit.healthBar = null;
    }
    function removeCharacter(unit) {
        removeHealthBar(unit);
        unit.g.removeFromParent();
    }

    // Battle lifecycle
    function spawnWave() { units.forEach(removeCharacter); units = []; let dir = side === 'rock' ? -1 : 1; for (let i = 0; i < 8 + wave * 4 + 8 + (wave === 5 ? 1 : 0); i++) {
        let ally = i < 8, boss = wave === 5 && i === 8, f = ally ? side : side === 'rock' ? 'ai' : 'rock', a = (i % 5 - 2) * 2.5, b = (ally ? -dir : dir) * (ally ? 7 : 15 + i % 6 * 3), g = createCharacter(f);
        if (isBlocked(a, b))
            a = 0;
        if (boss)
            g.scale.setScalar(2.8);
        W.add(g);
        const unit = { x: a, z: b, g, ally, hp: boss ? 650 : 100, maxHp: boss ? 650 : 100, cd: 0, boss, attackTime: null, attackTarget: null, impactDone: false };
        g.position.set(a, 0, b);
        attachHealthBar(unit);
        units.push(unit);
    } }
    function startGame(f) { units.forEach(removeCharacter); units = []; side = f; keys = {}; joy = [0, 0]; jump = fire = mining = false; bc = 0; broken = 0; power = 100; particles = []; for (const trail of laserTrails) trail.life = 0; updateLaserTrails(0); hp = 500; damageFlashUntil = 0; resetMusic(); initAudio(); wave = 1; kills = 0; x = 0; z = f === 'rock' ? 12 : -12; y = 1.7; vy = 0; yaw = f === 'rock' ? 0 : Math.PI; pitch = 0; cd = 0; buildWorld(); spawnWave(); playing = true; $('menu').style.display = 'none'; $('end').style.display = 'none'; $('hud').style.display = 'block'; }
    $('rock').onclick = () => startGame('rock');
    $('ai').onclick = () => startGame('ai');
    function returnToMenu() { playing = false; damageFlashUntil = 0; $('menu').style.display = 'flex'; $('hud').style.display = 'none'; $('end').style.display = 'none'; }
    $('back').onclick = $('again').onclick = returnToMenu;
    // World-space laser trails remain stationary after the weapon moves.
    const LASER_RANGE = 48;
    const LASER_LIFETIME = 0.5;
    let laserTrails = [];
    function traceLaser(origin, direction, range, shooter, friendly, includePlayer = false) {
        const ray = new T.Ray(origin, direction.clone().normalize());
        let distance = range, target = null, block = null;
        function test(box, unit, wall) {
            const point = ray.intersectBox(box, new T.Vector3());
            if (!point) return;
            const d = point.distanceTo(origin);
            if (d < distance) { distance = d; target = unit; block = wall; }
        }
        for (const b of walls) test(new T.Box3(new T.Vector3(b.x-1,b.base,b.z-1), new T.Vector3(b.x+1,b.base+b.h,b.z+1)), null, b);
        for (const u of units) {
            if (u === shooter || u.hp <= 0) continue;
            const scale = u.boss ? 2.8 : 1;
            test(new T.Box3(new T.Vector3(u.x-.65*scale,0,u.z-.65*scale),new T.Vector3(u.x+.65*scale,2.5*scale,u.z+.65*scale)),u,null);
        }
        if (includePlayer) test(new T.Box3(new T.Vector3(x-.35,y-1.7,z-.35),new T.Vector3(x+.35,y+.15,z+.35)),{player:true},null);
        return { end: ray.at(distance,new T.Vector3()), target, block };
    }
    function createLaserTrail(origin, end) {
        const delta = end.clone().sub(origin), length = delta.length();
        if (length < .001) return;
        const group = new T.Group();
        group.position.copy(origin).addScaledVector(delta,.5);
        group.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),delta.normalize());
        for (const [radius,color,opacity] of [[.025,0xeaffff,1],[.065,0x33ddff,.65],[.13,0x168cff,.22]]) {
            const material = new T.MeshBasicMaterial({color,transparent:true,opacity,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false});
            material.userData.initialOpacity = opacity;
            group.add(new T.Mesh(new T.CylinderGeometry(radius,radius,length,8),material));
        }
        W.add(group);
        laserTrails.push({group,life:LASER_LIFETIME, expiresAt: performance.now() + LASER_LIFETIME * 1000});
    }
    function updateLaserTrails(dt) {
        laserTrails = laserTrails.filter(trail => {
            trail.life = Math.min(trail.life, (trail.expiresAt - performance.now()) / 1000);
            for (const mesh of trail.group.children) mesh.material.opacity = mesh.material.userData.initialOpacity * Math.max(0,trail.life/LASER_LIFETIME);
            if (trail.life > 0) return true;
            trail.group.removeFromParent();
            for (const mesh of trail.group.children) { mesh.geometry.dispose(); mesh.material.dispose(); }
            return false;
        });
    }
    function playerLaser(range) {
        C.position.set(x,y,z); C.rotation.set(pitch,yaw,0);
        C.updateMatrixWorld(true);
        const origin = weapon.localToWorld(new T.Vector3(.45,-.35,-1.15));
        const forward = C.getWorldDirection(new T.Vector3());
        let aim = forward.clone().multiplyScalar(range).add(C.position);
        if (preferences.aimAssist && range === LASER_RANGE) {
            let bestAngle = .045;
            for (const unit of units) {
                if (unit.ally || unit.hp <= 0) continue;
                const center = new T.Vector3(unit.x, unit.boss ? 3.5 : 1.3, unit.z);
                const offset = center.clone().sub(origin);
                if (offset.length() > range) continue;
                const angle = forward.angleTo(offset);
                if (angle < bestAngle) {
                    const probe = traceLaser(origin, offset.clone(), range, null, true);
                    if (probe.target === unit) { bestAngle = angle; aim = center; }
                }
            }
        }
        const result = traceLaser(origin,aim.sub(origin),range,null,true);
        createLaserTrail(origin,result.end);
        return result;
    }
    function attackEnemy() {
        if (cd > 0 || !playing) return;
        cd = side === 'rock' ? .4 : .2;
        playSound(side === 'rock' ? 100 : 900);
        let best = null, d0 = Infinity;
        if (side === 'ai') best = playerLaser(LASER_RANGE).target;
        else for (const u of units) {
            const a=u.x-x,b=u.z-z,d=Math.hypot(a,b);
            if (!u.ally && u.hp>0 && d<7 && (-Math.sin(yaw)*a-Math.cos(yaw)*b)/Math.max(.1,d)>.45 && d<d0) {best=u;d0=d;}
        }
        if (best && !best.ally) damageCharacter(best, side === 'rock' ? 100 : 45, true);
    }
    let pad = { moveX: 0, moveY: 0, lookX: 0, lookY: 0, fire: false, jump: false, mine: false, power: false };

    // Physical controller input
    function pollGamepad() { let g = Array.from(navigator.getGamepads?.() || []).find(p => p && p.connected); let dead = v => Math.abs(v || 0) < .18 ? 0 : Math.sign(v) * (Math.abs(v) - .18) / .82; let pressed = i => !!(g?.buttons[i]?.pressed || g?.buttons[i]?.value > .35); pad = { moveX: dead(g?.axes[0]) + (pressed(15) ? 1 : 0) - (pressed(14) ? 1 : 0), moveY: dead(g?.axes[1]) + (pressed(13) ? 1 : 0) - (pressed(12) ? 1 : 0), lookX: dead(g?.axes[2]), lookY: dead(g?.axes[3]), fire: pressed(7) || pressed(5), jump: pressed(0), mine: pressed(6) || pressed(2), power: pressed(3) }; let label = g ? t('padConnected', { id: g.id }) + (g.mapping === 'standard' ? '' : t('padNonstandard')) : t('padWait'); if ($('padstatus').textContent !== label)
        $('padstatus').textContent = label; }

    // Player physics and enemy AI
    function updateGame(dt) { yaw -= ((keys.d ? 1 : 0) - (keys.a ? 1 : 0) + pad.lookX) * 2.2 * preferences.sensitivity / 50 * dt; pitch = Math.max(-1, Math.min(1, pitch + ((keys.w ? 1 : 0) - (keys.s ? 1 : 0) - pad.lookY) * 1.6 * preferences.sensitivity / 50 * dt)); cd = Math.max(0, cd - dt); let f = -joy[1] - pad.moveY + (keys.arrowup ? 1 : 0) - (keys.arrowdown ? 1 : 0), r = joy[0] + pad.moveX + (keys.arrowright ? 1 : 0) - (keys.arrowleft ? 1 : 0), l = Math.max(1, Math.hypot(f, r)); f /= l; r /= l; let dx = (-Math.sin(yaw) * f + Math.cos(yaw) * r) * preferences.moveSpeed * dt, dz = (-Math.cos(yaw) * f - Math.sin(yaw) * r) * preferences.moveSpeed * dt, feet = y - 1.7, g = getGroundHeight(x, z, feet); if (feet <= g + .04 && vy <= 0 && (jump || pad.jump || keys[' '] || (preferences.autoJump && Math.hypot(dx, dz) > .001 && isBlocked(x + dx * 3, z + dz * 3, feet) && !isBlocked(x + dx * 3, z + dz * 3, feet + 1.2))))
        vy = 8; let p = { x, z }; moveWithCollision(p, dx, dz, feet); x = Math.max(-58, Math.min(58, p.x)); z = Math.max(-58, Math.min(58, p.z)); vy -= 19 * dt; let next = feet + vy * dt, g2 = getGroundHeight(x, z, feet); if (vy <= 0 && next <= g2) {
        next = g2;
        vy = 0;
    } y = next + 1.7; if (fire || pad.fire || keys.shift)
        attackEnemy(); updateEffects(dt); if (mining || pad.mine || keys.m)
        mineBlock(); if (keys.q || pad.power)
        activatePower(); for (let u of units) {
        if (u.hp <= 0)
            continue;
        let t = u.ally ? null : { x, z, player: true }, d = t ? Math.hypot(x - u.x, z - u.z) : Infinity;
        for (let v of units)
            if (v.hp > 0 && v.ally !== u.ally) {
                let n = Math.hypot(v.x - u.x, v.z - u.z);
                if (n < d) {
                    d = n;
                    t = v;
                }
            }
        const oldX = u.x, oldZ = u.z;
        u.cd -= dt;
        if (u.attackTime != null) {
            // Damage is applied at the visible impact, not at wind-up.
            u.attackTime += dt;
            const target = u.attackTarget;
            if (!u.impactDone && u.attackTime >= ATTACK_IMPACT) {
                u.impactDone = true;
                const tx = target.player ? x : target.x;
                const tz = target.player ? z : target.z;
                if (u.g.userData.rig.faction === 'ai') {
                    animateCharacter(u,0,0);
                    u.g.updateMatrixWorld(true);
                    const origin = u.g.userData.rig.muzzle.localToWorld(new T.Vector3(0,-.22,.63));
                    const aim = new T.Vector3(tx,target.player ? y-.2 : (target.boss?3.5:1.3),tz);
                    const result = traceLaser(origin,aim.sub(origin),LASER_RANGE,u,u.ally,!u.ally);
                    createLaserTrail(origin,result.end);
                    playSound(900,.15,.025);
                    if (result.target?.player) damagePlayer(u.boss ? 22 : 8);
                    else if (result.target && result.target.ally !== u.ally) {
                        damageCharacter(result.target, 8);
                    }
                } else if ((target.player || target.hp > 0) && Math.hypot(tx - u.x, tz - u.z) < 2.8) {
                    if (target.player) damagePlayer(u.boss ? 22 : 8);
                    else {
                        damageCharacter(target, 8);
                    }
                }
            }
            if (u.attackTime >= ATTACK_DURATION) {
                u.attackTime = null;
                u.attackTarget = null;
            }
        } else if (t) {
            const a = t.x - u.x, b = t.z - u.z;
            u.g.rotation.y = Math.atan2(a, b);
            const attackRange = u.g.userData.rig.faction === 'ai' ? 18 : 2.5;
            if (d > attackRange - .5) {
                moveWithCollision(u, a / d * 2.7 * dt, b / d * 2.7 * dt);
                if (Math.hypot(u.x - oldX, u.z - oldZ) < .01)
                    moveWithCollision(u, b / d * 2.7 * dt, -a / d * 2.7 * dt);
            }
            if (d < attackRange && u.cd <= 0) {
                u.cd = 1.3;
                u.attackTime = 0;
                u.attackTarget = t;
                u.impactDone = false;
            }
        }
        u.g.position.set(u.x, 0, u.z);
        animateCharacter(u, dt, Math.hypot(u.x - oldX, u.z - oldZ));
    } let n = units.filter(u => !u.ally && u.hp > 0).length; if (hp <= 0 || (!n && wave === 5)) {
        playBattleCue(hp <= 0 ? "defeat" : "victory");
        playing = false;
        $('end').style.display = 'flex';
        $('result').textContent = hp <= 0 ? t('defeat') : t('victory');
    }
    else if (!n) {
        wave++;
        hp = Math.min(500, hp + 150);
        spawnWave();
    } $('stats').innerHTML = t('health') + ' ' + Math.max(0, hp) + '/500<br>' + t('wave') + ' ' + wave + '/5 · ' + t('kills') + ' ' + kills + '<br>' + t('enemies') + ' ' + n + '<br>' + t('broken') + ' ' + broken; C.position.set(x, y, z); C.rotation.set(pitch, yaw, 0); weapon.rotation.x = -cd * .5;
        // Update after all damage has been resolved for this frame.
        units.forEach(updateHealthBar);
        if (playing) updateBattleMusic();
        R.render(S, C); }

    // Rendering and animation loop
    function resizeRenderer() { R.setSize(innerWidth, innerHeight, false); if (C) {
        C.aspect = innerWidth / innerHeight;
        C.updateProjectionMatrix();
    } }
    window.addEventListener('resize', resizeRenderer);
    document.addEventListener('fullscreenchange', resizeRenderer);
    let last = 0;
    function animationLoop(t) { requestAnimationFrame(animationLoop); let dt = Math.min(.04, (t - last) / 1000 || .016); last = t; pollGamepad(); updateLaserTrails(dt); updateDamageFlash(); if (playing && !settingsPaused)
        updateGame(dt); }
    requestAnimationFrame(animationLoop);
    let stick = $('stick'), pid = null;

    // Touch input
    function updateJoystick(e) { let b = stick.getBoundingClientRect(), a = e.clientX - b.left - b.width / 2, c = e.clientY - b.top - b.height / 2, l = Math.max(44, Math.hypot(a, c)); joy = [a / l, c / l]; $('knob').style.transform = `translate(${joy[0] * 44}px,${joy[1] * 44}px)`; }
    stick.onpointerdown = e => { pid = e.pointerId; stick.setPointerCapture(pid); updateJoystick(e); };
    stick.onpointermove = e => { if (e.pointerId === pid)
        updateJoystick(e); };
    stick.onpointerup = stick.onpointercancel = stick.onlostpointercapture = e => { if (e.pointerId === pid) {
        pid = null;
        joy = [0, 0];
        $('knob').style.transform = 'none';
    } };
    function bindHoldButton(id, fn) { let b = $(id); b.onpointerdown = e => { b.setPointerCapture(e.pointerId); fn(true); }; b.onpointerup = b.onpointercancel = b.onlostpointercapture = () => fn(false); }
    bindHoldButton('jump', v => jump = v);
    bindHoldButton('fire', v => { fire = v; if (v)
        attackEnemy(); });
    let look = null, cv = $('view');
    cv.onpointerdown = e => { look = [e.pointerId, e.clientX, e.clientY]; cv.setPointerCapture(e.pointerId); };
    cv.onpointermove = e => { if (look && look[0] === e.pointerId) {
        yaw -= (e.clientX - look[1]) * .005 * preferences.sensitivity / 50;
        pitch = Math.max(-1, Math.min(1, pitch - (e.clientY - look[2]) * .005 * preferences.sensitivity / 50));
        look = [e.pointerId, e.clientX, e.clientY];
    } };
    cv.onpointerup = cv.onpointercancel = () => look = null;
    window.onkeydown = e => { if (settingsPaused)
        return; keys[e.key.toLowerCase()] = true; if (playing && [' ', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Shift'].includes(e.key))
        e.preventDefault(); };
    window.onkeyup = e => keys[e.key.toLowerCase()] = false;
    window.onblur = () => { keys = {}; joy = [0, 0]; jump = fire = mining = false; };
    resizeRenderer();
    const hard = { soil: 50, stone: 150, brick: 200, metal: 300, panel: 300, obsidian: 500, diamond: 750, lava: 150 };
    let broken = 0, power = 100, mining = false, bc = 0, particles = [], audio, next = 0, beat = 0;
    let musicGain, effectsGain;
    function applyPreferences() {
        R.setPixelRatio(Math.min(devicePixelRatio, {low:1,medium:1.5,high:2}[preferences.quality] || 1.5));
        resizeRenderer();
        if (audio && musicGain && effectsGain) {
            musicGain.gain.setTargetAtTime(preferences.mute || settingsPaused ? 0 : preferences.musicVolume / 35, audio.currentTime, .04);
            effectsGain.gain.setTargetAtTime(preferences.mute || settingsPaused ? 0 : preferences.effectsVolume / 65, audio.currentTime, .04);
        }
    }

    // Synthesized audio
    function initAudio() { try {
        audio ??= new (window.AudioContext || window.webkitAudioContext)();
        if (!musicGain) {
            musicGain = audio.createGain(); effectsGain = audio.createGain();
            musicGain.connect(audio.destination); effectsGain.connect(audio.destination);
        }
        applyPreferences();
        audio.resume();
    }
    catch (e) { } }
    function playSound(f, d = .18, v = .08) { if (!audio)
        return; let o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime; o.type = 'triangle'; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(Math.max(25, f / 3), t + d); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + d); o.connect(g); g.connect(effectsGain); o.start(); o.stop(t + d); }

    // Mining raycast and block destruction
    function findTargetBlock() { let dir = new T.Vector3(-Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch)), ray = new T.Ray(new T.Vector3(x, y, z), dir), best = null, dist = side === 'rock' ? 6 : 35; for (let b of walls) {
        let p = ray.intersectBox(new T.Box3(new T.Vector3(b.x - 1, b.base, b.z - 1), new T.Vector3(b.x + 1, b.base + b.h, b.z + 1)), new T.Vector3());
        if (p && p.distanceTo(ray.origin) < dist) {
            dist = p.distanceTo(ray.origin);
            best = b;
        }
    } return best; }
    function damageBlock(b, d) { b.hp -= d; for (let i = 0; i < (preferences.particles ? 12 : 0); i++) {
        let g = createCube(W, b.k, b.x, b.base + b.h / 2, b.z, .15, .15, .15);
        particles.push({ g, v: new T.Vector3((Math.random() - .5) * 6, Math.random() * 5, (Math.random() - .5) * 6), life: .6 });
    } if (b.crack)
        W.remove(b.crack); if (b.hp <= 0) {
        b.mesh.setMatrixAt(b.index, new T.Matrix4().makeScale(0, 0, 0));
        b.mesh.instanceMatrix.needsUpdate = true;
        walls = walls.filter(o => o !== b);
        broken++;
        playSound(65, .35);
    }
    else {
        let v = [];
        for (let i = 0; i < Math.ceil((1 - b.hp / b.max) * 6); i++)
            for (let sign of [-1, 1]) {
                let a = b.x - .8 + i * .25;
                v.push(a, b.base + .1, b.z + sign * 1.01, a + .2, b.base + b.h * .6, b.z + sign * 1.01, a + .2, b.base + b.h * .6, b.z + sign * 1.01, a - .1, b.base + b.h * .95, b.z + sign * 1.01);
            }
        let g = new T.BufferGeometry();
        g.setAttribute('position', new T.Float32BufferAttribute(v, 3));
        b.crack = new T.LineSegments(g, new T.LineBasicMaterial({ color: 0x191515 }));
        W.add(b.crack);
    } }
    function mineBlock() { if (!playing || bc > 0)
        return; bc = side === 'rock' ? .36 : .2; let b = side === 'ai' ? playerLaser(35).block : findTargetBlock(); playSound(side === 'rock' ? 130 : 850); if (b)
        damageBlock(b, side === 'rock' ? 50 : 30); }
    function activatePower() { if (!playing || power < 100)
        return; power = 0; playSound(65, .8, .2); for (let b of [...walls])
        if (Math.hypot(b.x - x, b.z - z) < 7)
            damageBlock(b, 250); for (let u of units)
        if (!u.ally && u.hp > 0 && Math.hypot(u.x - x, u.z - z) < 15) {
            damageCharacter(u, 220, true);
        } }

    // Particles, HUD and music
    function updateEffects(dt) { bc = Math.max(0, bc - dt); power = Math.min(100, power + dt * 7); $('power').textContent = '✦ ' + Math.floor(power) + '%'; let b = findTargetBlock(); $('target').textContent = b ? t(b.k) + ' · ' + b.hp + '/' + b.max + ' ' + t('hp') : ''; for (let p of particles) {
        p.life -= dt;
        p.g.position.addScaledVector(p.v, dt);
        p.v.y -= 8 * dt;
        p.g.rotation.x += dt * 5;
        if (p.life <= 0) {
            W.remove(p.g);
            p.g.geometry.dispose();
        }
    } particles = particles.filter(p => p.life > 0); }

    // Screen-edge damage feedback: two short, translucent pulses.
    let damageFlashUntil = 0;
    const damageOverlay = $('damageFlash');
    function damagePlayer(amount) {
        if (hp <= 0) return;
        hp = Math.max(0, hp - amount);
        damageFlashUntil = performance.now() + 420;
        playBattleCue('damage');
    }
    function updateDamageFlash() {
        const remaining = damageFlashUntil - performance.now();
        const elapsed = 420 - remaining;
        damageOverlay.style.opacity = remaining > 0
            ? String((elapsed < 100 ? 1 : elapsed < 180 ? .18 : .65) * remaining / 420)
            : '0';
    }
    function damageCharacter(unit, amount, playerKill = false) {
        if (!unit || unit.hp <= 0) return;
        unit.hp = Math.max(0, unit.hp - amount);
        if (unit.hp !== 0) return;
        if (playerKill && !unit.ally) kills++;
        playBattleCue(unit.ally ? 'allyLost' : 'enemyDown');
        removeCharacter(unit);
    }

    // Original looping score, with three arrangements of the same motif.
    let musicMode = 'normal';
    let lastCue = {};
    function resetMusic() { beat = 0; next = 0; musicMode = 'normal'; lastCue = {}; }
    function note(frequency, duration, volume, type = 'triangle', delay = 0, endFrequency = frequency, bus = effectsGain) {
        if (!audio || audio.state !== 'running') return;
        const start = audio.currentTime + delay;
        const oscillator = audio.createOscillator();
        const envelope = audio.createGain();
        oscillator.type = type;
        oscillator.frequency.setValueAtTime(frequency, start);
        oscillator.frequency.exponentialRampToValueAtTime(Math.max(20, endFrequency), start + duration);
        envelope.gain.setValueAtTime(.001, start);
        envelope.gain.exponentialRampToValueAtTime(volume, start + .012);
        envelope.gain.exponentialRampToValueAtTime(.001, start + duration);
        oscillator.connect(envelope);
        envelope.connect(bus);
        oscillator.start(start);
        oscillator.stop(start + duration + .01);
        oscillator.onended = () => { oscillator.disconnect(); envelope.disconnect(); };
    }
    function playBattleCue(kind) {
        if (!audio) return;
        const now = audio.currentTime;
        // Prevent simultaneous casualties from producing excessive volume.
        if (now - (lastCue[kind] ?? -Infinity) < .09) return;
        lastCue[kind] = now;
        if (kind === 'damage') {
            note(115,.24,.17,'sawtooth',0,35);
            note(190,.12,.07,'square',0,65);
        } else if (kind === 'enemyDown') {
            [330,495,660].forEach((f,j) => note(f,.19,.07,'triangle',j*.075));
        } else if (kind === 'allyLost') {
            [294,220,147].forEach((f,j) => note(f,.33,.08,'triangle',j*.12));
        } else {
            const notes = kind === 'victory' ? [262,330,392,523] : [262,196,147,110];
            notes.forEach((f,j) => note(f,.6,.09,'triangle',j*.17));
        }
    }
    function musicNote(frequency, duration, volume, type = 'triangle', delay = 0, endFrequency = frequency) {
        note(frequency, duration, volume, type, delay, endFrequency, musicGain);
    }
    function updateBattleMusic() {
        if (!audio || audio.state !== 'running') return;
        const now = audio.currentTime;
        if (now < next) return;
        const health = hp / 500;
        const allies = units.filter(u => u.ally && u.hp > 0).length;
        const enemies = units.filter(u => !u.ally && u.hp > 0).length;
        // Hysteresis avoids rapid switching at the danger threshold.
        const danger = health <= (musicMode === 'danger' ? .36 : .28) || (allies <= 2 && enemies >= 8 && health < .55);
        const winning = health >= .40 && enemies <= (wave === 5 ? 5 : 3);
        musicMode = danger ? 'danger' : winning ? 'hopeful' : 'normal';
        const step = beat % 16;
        const root = [110, 87.307, 130.813, 98][Math.floor(beat / 16) % 4];
        const melody = [1,1.5,2,1.5,1.2,1.5,2,1.5,1,1.5,2,2.4,2,1.5,1.2,1.5];
        const interval = musicMode === 'danger' ? .16 : musicMode === 'hopeful' ? .29 : .24;
        musicNote(root * melody[step], interval*.95, .035, 'triangle');
        if (step % 4 === 0) {
            musicNote(root/2, interval*3.5, .045, 'triangle');
            musicNote(65,.15,musicMode === 'danger' ? .09 : .045,'sine',0,29);
        }
        if (musicMode === 'danger') {
            if (step % 2 === 0) musicNote(root*.5,.13,.035,'sawtooth',0,root*.45);
            if (step % 4 === 2) musicNote(80,.1,.055,'sine',0,35);
        } else if (musicMode === 'hopeful' && step % 4 === 0) {
            // Major harmony and a sustained upper voice give the motif a hopeful character.
            [1,1.25,1.5,2].forEach(r => musicNote(root*r*2,interval*3.8,.018,'triangle'));
        } else if (step % 8 === 0) {
            [1,1.2,1.5].forEach(r => musicNote(root*r,interval*6,.013,'triangle'));
        }
        beat++;
        next = now + interval;
    }
    // Pause the battle while editing settings.
    $('settingsOpen').onclick = () => { settingsPaused = true; keys = {}; joy = [0, 0]; jump = fire = mining = false; $('knob').style.transform = 'none'; look = null; $('settingsExit').hidden = !playing; $('settingsClose').dataset.i18n = playing ? 'resume' : 'close'; $('settingsClose').textContent = t($('settingsClose').dataset.i18n); $('settingsPanel').hidden = false; applyPreferences(); };
    $('settingsClose').onclick = () => { settingsPaused = false; keys = {}; $('settingsPanel').hidden = true; applyPreferences(); };
    $('settingsExit').onclick = () => { $('settingsClose').onclick(); returnToMenu(); };
    document.addEventListener('pepe-language-change', () => { $('note').textContent = t('ready'); $('full').textContent = t(document.fullscreenElement || document.webkitFullscreenElement ? 'exitFull' : 'full'); if ($('end').style.display === 'flex')
        $('result').textContent = t(hp <= 0 ? 'defeat' : 'victory'); pollGamepad(); });
    bindHoldButton('mine', v => { mining = v; if (v)
        mineBlock(); });
    $('power').onclick = activatePower;
})().catch(e => { document.getElementById("note").textContent = window.i18n.t("error", { message: e.message }); });
