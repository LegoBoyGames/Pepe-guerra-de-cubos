// English is the canonical dictionary.
window.i18n = (() => {
 const messages = {
  "en": {
    "title": "PEPE — Cube War",
    "universe": "PEPE UNIVERSE",
    "heading": "DESTRUCTIBLE WORLD 6.8",
    "choose": "Choose your army",
    "rock": "Magma hammer",
    "ai": "Plasma cannon",
    "features": "500 HP · 5 waves · Multitouch joystick",
    "padHelp": "Controller: left stick moves · right stick looks · A/✕ jumps · RT/R2 attacks · LT/L2 mines · Y/△ power",
    "loading": "Loading Three.js…",
    "ready": "3D engine ready · Arrows: move · WASD: look · Shift: attack · Space: jump · M: mine · Q: power",
    "jump": "↑ JUMP",
    "mine": "⛏ MINE",
    "power": "✦ POWER",
    "attack": "⚔ ATTACK",
    "menu": "Menu",
    "again": "Return to menu",
    "padWait": "Controller: connect and press a button",
    "padConnected": "Controller connected: {id}",
    "padNonstandard": " (nonstandard mapping)",
    "full": "⛶ Fullscreen",
    "exitFull": "Exit fullscreen",
    "fullError": "Fullscreen is restricted by your browser. The game already fills the window.",
    "loadError": "Could not load Three.js. Check your internet connection and reload.",
    "error": "Loading error: {message}",
    "defeat": "Defeat",
    "victory": "Supreme victory!",
    "health": "HEALTH",
    "wave": "Wave",
    "kills": "Kills",
    "enemies": "Enemies",
    "broken": "Blocks broken",
    "hp": "HP",
    "settings": "Settings",
    "language": "Language",
    "auto": "Browser language (automatic)",
    "close": "Close",
    "soil": "Soil",
    "stone": "Stone",
    "brick": "Brick",
    "metal": "Metal",
    "panel": "Metal panel",
    "obsidian": "Obsidian",
    "diamond": "Diamond",
    "lava": "Magma"
  },
  "es": {
    "title": "PEPE — Guerra de cubos",
    "universe": "UNIVERSO DE PEPE",
    "heading": "MUNDO DESTRUCTIBLE 6.8",
    "choose": "Elige tu ejército",
    "rock": "Martillo de magma",
    "ai": "Cañón de plasma",
    "features": "500 PV · 5 oleadas · Joystick multitáctil",
    "padHelp": "Mando: stick izquierdo mueve · derecho mira · A/✕ salta · RT/R2 ataca · LT/L2 mina · Y/△ poder",
    "loading": "Cargando Three.js…",
    "ready": "Motor 3D preparado · Flechas: mover · WASD: mirar · Shift: atacar · Espacio: saltar · M: minar · Q: poder",
    "jump": "↑ SALTAR",
    "mine": "⛏ ROMPER",
    "power": "✦ PODER",
    "attack": "⚔ ATACAR",
    "menu": "Menú",
    "again": "Volver al menú",
    "padWait": "Mando: conecta y pulsa un botón",
    "padConnected": "Mando conectado: {id}",
    "padNonstandard": " (asignación no estándar)",
    "full": "⛶ Pantalla completa",
    "exitFull": "Salir de pantalla completa",
    "fullError": "El navegador limita la pantalla completa. El juego ya ocupa toda la ventana. En Safari puedes añadirlo a la pantalla de inicio.",
    "loadError": "No se pudo cargar Three.js. Comprueba tu conexión a internet y recarga.",
    "error": "Error al cargar: {message}",
    "defeat": "Derrota",
    "victory": "¡Victoria suprema!",
    "health": "VIDA",
    "wave": "Oleada",
    "kills": "Bajas",
    "enemies": "Enemigos",
    "broken": "Bloques rotos",
    "hp": "PV",
    "settings": "Configuración",
    "language": "Idioma",
    "auto": "Idioma del navegador (automático)",
    "close": "Cerrar",
    "soil": "Tierra",
    "stone": "Piedra",
    "brick": "Ladrillos",
    "metal": "Metal",
    "panel": "Panel metálico",
    "obsidian": "Obsidiana",
    "diamond": "Diamante",
    "lava": "Magma"
  },
  "fr": {
    "title": "PEPE — Guerre de cubes",
    "universe": "UNIVERS DE PEPE",
    "heading": "MONDE DESTRUCTIBLE 6.8",
    "choose": "Choisissez votre armée",
    "rock": "Marteau de magma",
    "ai": "Canon à plasma",
    "features": "500 PV · 5 vagues · Joystick multitactile",
    "padHelp": "Manette : stick gauche déplacement · droit caméra · A/✕ saut · RT/R2 attaque · LT/L2 minage · Y/△ pouvoir",
    "loading": "Chargement de Three.js…",
    "ready": "Moteur 3D prêt · Flèches : déplacement · WASD : caméra · Shift : attaque · Espace : saut · M : minage · Q : pouvoir",
    "jump": "↑ SAUTER",
    "mine": "⛏ MINER",
    "power": "✦ POUVOIR",
    "attack": "⚔ ATTAQUER",
    "menu": "Menu",
    "again": "Retour au menu",
    "padWait": "Manette : connectez et appuyez sur un bouton",
    "padConnected": "Manette connectée : {id}",
    "padNonstandard": " (configuration non standard)",
    "full": "⛶ Plein écran",
    "exitFull": "Quitter le plein écran",
    "fullError": "Le navigateur limite le plein écran. Le jeu occupe déjà toute la fenêtre.",
    "loadError": "Impossible de charger Three.js. Vérifiez votre connexion et rechargez.",
    "error": "Erreur de chargement : {message}",
    "defeat": "Défaite",
    "victory": "Victoire suprême !",
    "health": "VIE",
    "wave": "Vague",
    "kills": "Éliminations",
    "enemies": "Ennemis",
    "broken": "Blocs détruits",
    "hp": "PV",
    "settings": "Paramètres",
    "language": "Langue",
    "auto": "Langue du navigateur (automatique)",
    "close": "Fermer",
    "soil": "Terre",
    "stone": "Pierre",
    "brick": "Brique",
    "metal": "Métal",
    "panel": "Panneau métallique",
    "obsidian": "Obsidienne",
    "diamond": "Diamant",
    "lava": "Magma"
  },
  "zh": {
    "title": "PEPE — 方块战争",
    "universe": "佩佩宇宙",
    "heading": "可破坏世界 6.8",
    "choose": "选择你的军队",
    "rock": "岩浆战锤",
    "ai": "等离子炮",
    "features": "500 生命值 · 5 波敌人 · 多点触控摇杆",
    "padHelp": "手柄：左摇杆移动 · 右摇杆视角 · A/✕ 跳跃 · RT/R2 攻击 · LT/L2 挖掘 · Y/△ 技能",
    "loading": "正在加载 Three.js…",
    "ready": "3D 引擎就绪 · 方向键移动 · WASD 视角 · Shift 攻击 · 空格跳跃 · M 挖掘 · Q 技能",
    "jump": "↑ 跳跃",
    "mine": "⛏ 挖掘",
    "power": "✦ 技能",
    "attack": "⚔ 攻击",
    "menu": "菜单",
    "again": "返回菜单",
    "padWait": "手柄：连接后按任意键",
    "padConnected": "手柄已连接：{id}",
    "padNonstandard": "（非标准映射）",
    "full": "⛶ 全屏",
    "exitFull": "退出全屏",
    "fullError": "浏览器限制全屏。游戏已填满窗口。",
    "loadError": "无法加载 Three.js。请检查网络连接并刷新。",
    "error": "加载错误：{message}",
    "defeat": "失败",
    "victory": "终极胜利！",
    "health": "生命值",
    "wave": "波次",
    "kills": "击败",
    "enemies": "敌人",
    "broken": "已破坏方块",
    "hp": "生命值",
    "settings": "设置",
    "language": "语言",
    "auto": "浏览器语言（自动）",
    "close": "关闭",
    "soil": "泥土",
    "stone": "石头",
    "brick": "砖块",
    "metal": "金属",
    "panel": "金属板",
    "obsidian": "黑曜石",
    "diamond": "钻石",
    "lava": "岩浆"
  }
};
 const storageKey = 'pepe.language';
 let preference = 'auto';
 try { preference = localStorage.getItem(storageKey) || 'auto'; } catch {}
 if (preference !== 'auto' && !messages[preference]) preference = 'auto';
 function detect() {
   for (const locale of navigator.languages || [navigator.language]) {
     const code = String(locale).toLowerCase().split(/[-_]/)[0];
     if (messages[code]) return code;
   }
   return 'en';
 }
 function language() { return preference === 'auto' ? detect() : preference; }
 function t(key, params = {}) {
   return (messages[language()][key] ?? messages.en[key] ?? key).replace(/\{(\w+)\}/g, (match, name) => String(params[name] ?? match));
 }
 function render() {
   document.documentElement.lang = language() === 'zh' ? 'zh-Hans' : language();
   document.querySelectorAll('[data-i18n]').forEach(el => { el.textContent = t(el.dataset.i18n); });
   document.getElementById('languageSelect').value = preference;
 }
 function setLanguage(value) {
   preference = messages[value] ? value : 'auto';
   try { localStorage.setItem(storageKey, preference); } catch {}
   render();
   document.dispatchEvent(new Event('pepe-language-change'));
 }
 document.getElementById('languageSelect').addEventListener('change', e => setLanguage(e.target.value));
 window.addEventListener('languagechange', () => { if (preference === 'auto') setLanguage('auto'); });
 render();
 return { t, setLanguage, language };
})();
