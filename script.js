// Dessine le réseau de neurones derrière la page.
// 1. fibre() et dessinerFond() : le tissu de neurones, dessiné une seule fois.
// 2. dessinerLien() : les connexions entre les vrais liens de la page.
// 3. animer() : redessine tout à chaque image, avec les signaux qui voyagent.

const toile = document.getElementById("reseau");
const ctx = toile.getContext("2d");

// Une image invisible où l'on garde le tissu déjà dessiné
const fond = document.createElement("canvas");

// Quel neurone est relié à quel autre (ce sont les id du HTML)
const LIENS = [
  ["n-amr", "n-360"], ["n-amr", "n-chat"], ["n-amr", "n-vols"],
  ["n-amr", "n-parcours"], ["n-amr", "n-contact"],
  ["n-360", "n-webgl"], ["n-360", "n-voix"], ["n-360", "n-parcours"],
  ["n-chat", "n-java"], ["n-chat", "n-tcp"], ["n-tcp", "n-parcours"],
  ["n-vols", "n-python"], ["n-vols", "n-sql"], ["n-contact", "n-python"],
];

// Vrai si l'utilisateur a demandé moins d'animations
const calme = matchMedia("(prefers-reduced-motion: reduce)").matches;

let survol = "";   // id du neurone sous la souris


// Une fibre avance pas à pas en tournant un peu au hasard.
// Parfois elle crée une branche : la fonction s'appelle elle-même.
function fibre(c, x, y, angle, pas, epaisseur) {
  c.lineWidth = epaisseur;
  c.beginPath();
  c.moveTo(x, y);
  const branches = [];

  for (let i = 0; i < pas; i++) {
    angle += (Math.random() - 0.5) * 0.55;
    x += Math.cos(angle) * 7;
    y += Math.sin(angle) * 7;
    c.lineTo(x, y);

    if (Math.random() < 0.05) {
      c.fillRect(x, y, 2, 2);   // petit point lumineux
    }
    if (epaisseur > 0.6 && Math.random() < 0.06) {
      branches.push([x, y, angle + (Math.random() < 0.5 ? 0.8 : -0.8)]);
    }
  }
  c.stroke();

  for (const [bx, by, ba] of branches) {
    fibre(c, bx, by, ba, pas * 0.5, epaisseur * 0.55);
  }
}


// Dessine tout le tissu, une seule fois
function dessinerFond() {
  toile.width = innerWidth;
  toile.height = innerHeight;
  fond.width = innerWidth + 60;
  fond.height = innerHeight + 60;

  const c = fond.getContext("2d");
  c.globalCompositeOperation = "lighter";   // les fibres qui se croisent brillent
  c.fillStyle = "#6be4ff";

  // Un neurone au hasard dans chaque case de 240 pixels : pas de grand trou vide
  for (let coinX = 0; coinX < fond.width; coinX += 240) {
    for (let coinY = 0; coinY < fond.height; coinY += 240) {
      const x = coinX + Math.random() * 240;
      const y = coinY + Math.random() * 240;

      for (let f = 0; f < 7; f++) {
        c.strokeStyle = f % 3 === 0 ? "rgba(31, 143, 255, 0.55)" : "rgba(10, 84, 175, 0.5)";
        fibre(c, x, y, Math.random() * 6.28, 60, 1.8);
      }
      halo(c, x, y, 26, 0.7);
    }
  }
}


// Un rond de lumière
function halo(c, x, y, rayon, force) {
  const g = c.createRadialGradient(x, y, 0, x, y, rayon);
  g.addColorStop(0, `rgba(190, 245, 255, ${force})`);
  g.addColorStop(0.3, `rgba(31, 143, 255, ${force * 0.5})`);
  g.addColorStop(1, "rgba(31, 143, 255, 0)");
  c.fillStyle = g;
  c.fillRect(x - rayon, y - rayon, rayon * 2, rayon * 2);
  c.fillStyle = "#6be4ff";
}


// Le centre d'un élément de la page
function centre(id) {
  const r = document.getElementById(id).getBoundingClientRect();
  return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
}


// Relie deux neurones avec plusieurs courbes, et y fait passer un signal
function dessinerLien(lien, numero, temps) {
  const a = centre(lien[0]);
  const b = centre(lien[1]);
  const actif = lien.includes(survol);

  for (let i = 0; i < 4; i++) {
    // Le point m tire la courbe sur le côté ; il bouge doucement
    const ecart = (i - 1.5) * 38 + Math.sin(temps / 1500 + numero + i) * 14;
    const m = {
      x: (a.x + b.x) / 2 + (b.y - a.y) * 0.12 + ecart,
      y: (a.y + b.y) / 2 - (b.x - a.x) * 0.12 + ecart,
    };

    ctx.strokeStyle = actif ? "#6be4ff" : "rgba(45, 155, 255, 0.75)";
    ctx.lineWidth = i === 1 ? 2.4 : 1.1;
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.quadraticCurveTo(m.x, m.y, b.x, b.y);
    ctx.stroke();

    // t va de 0 (départ) à 1 (arrivée) : c'est la position du signal
    if (i < 2 && !calme) {
      const t = (temps / (actif ? 900 : 2600) + numero * 0.37 + i * 0.5) % 1;
      const x = (1 - t) ** 2 * a.x + 2 * (1 - t) * t * m.x + t ** 2 * b.x;
      const y = (1 - t) ** 2 * a.y + 2 * (1 - t) * t * m.y + t ** 2 * b.y;
      halo(ctx, x, y, 14, 1);
    }
  }
}


// Une image de l'animation
function animer(temps) {
  ctx.clearRect(0, 0, toile.width, toile.height);

  // Le tissu flotte un peu, et devient discret quand on descend dans la page
  ctx.globalAlpha = Math.max(0.35, 0.8 - scrollY / innerHeight);
  const dx = calme ? 0 : Math.sin(temps / 5000) * 25;
  const dy = calme ? 0 : Math.cos(temps / 6000) * 25;
  ctx.drawImage(fond, dx - 30, dy - 30);
  ctx.globalAlpha = 1;

  // Les liens ne sont visibles que dans l'accueil
  if (scrollY < innerHeight) {
    LIENS.forEach((lien, numero) => dessinerLien(lien, numero, temps));
  }

  if (!calme) requestAnimationFrame(animer);
}


// Un neurone survolé (ou choisi au clavier) allume ses connexions
document.querySelectorAll(".neurone").forEach((n) => {
  const allumer = () => { survol = n.id; if (calme) animer(0); };
  const eteindre = () => { survol = ""; if (calme) animer(0); };
  n.addEventListener("mouseenter", allumer);
  n.addEventListener("focus", allumer);
  n.addEventListener("mouseleave", eteindre);
  n.addEventListener("blur", eteindre);
});

// Sur téléphone la hauteur change en défilant : on redessine seulement
// si la largeur change, ou si la fenêtre devient plus haute que le dessin
addEventListener("resize", () => {
  if (innerWidth !== toile.width || innerHeight > toile.height) {
    dessinerFond();
    if (calme) animer(0);
  }
});

if (calme) addEventListener("scroll", () => animer(0));

dessinerFond();
animer(0);
