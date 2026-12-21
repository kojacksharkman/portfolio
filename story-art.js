// Each shot is a pure function of narration time so the viewer can scrub in either direction.
// Artwork is composed in a 960 x 500 camera gate and extends into the side margins.
let g;
const paper = "#f6f3eb",
  ink = "#111113",
  steel = "#939398",
  tau = 2 * Math.PI;
const clamp = (n) => Math.max(0, Math.min(1, n));
function ease(t) {
  t = clamp(t);
  return t * t * (3 - 2 * t);
}
function stage(x, y, scale, fn, angle = 0) {
  g.save();
  g.translate(x, y);
  g.rotate(angle);
  g.scale(scale, scale);
  fn();
  g.restore();
}
function wash(y, h, ...tones) {
  const gradient = g.createLinearGradient(0, y, 0, y + h);
  tones.forEach((c, i) => gradient.addColorStop(i / (tones.length - 1), c));
  return gradient;
}
function paint(fill, border, w = 1) {
  if (fill) {
    g.fillStyle = fill;
    g.fill();
  }
  if (border) {
    g.strokeStyle = border;
    g.lineWidth = w;
    g.stroke();
  }
}
function box(x, y, w, h, r, c, b, l) {
  g.beginPath();
  g.roundRect(x, y, w, h, r);
  paint(c, b, l);
}
function oval(x, y, w, h, c, b, l) {
  g.beginPath();
  g.ellipse(x, y, w, h, 0, 0, tau);
  paint(c, b, l);
}
function path(points, c, b, w = 1) {
  g.beginPath();
  for (let i = 0; i < points.length; i += 2) g.lineTo(points[i], points[i + 1]);
  paint(c, b, w);
}
function text(
  value,
  x,
  y,
  size,
  c = paper,
  weight = 600,
  font = "Archivo, sans-serif",
) {
  g.font = weight + " " + size + "px " + font;
  g.fillStyle = c;
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillText(value, x, y);
}
function glow(x, y, r, n = 0.36) {
  const grad = g.createRadialGradient(x, y, 0, x, y, r);
  grad.addColorStop(0, "rgba(255,249,224," + n + ")");
  grad.addColorStop(1, "rgba(255,249,224,0)");
  box(x - r, y - r, 2 * r, 2 * r, 0, grad);
}
function stars(t) {
  for (let i = 1; i <= 180; i++) {
    const x = ((i * 1391.7 + t * (i % 5) * 4) % 1660) - 350,
      y = ((i * i * 1.41) % 620) - 60;
    oval(x, y, (i % 3) * 0.53 + 0.35, 0.85, "#fff6");
  }
}
function city(t) {
  glow(490, 296, 460, 0.34);
  for (let layer = 0; layer < 3; layer++) {
    const step = 39 + layer * 23;
    for (let j = -8; j < 30; j++) {
      const x = j * step - 38 * t * (layer + 1),
        h = 38 + Math.sin(j * 47 + layer) * 65 + 95 + layer * 10;
      const y = 325 + 48 * layer - h;
      box(
        x,
        y,
        step - 3,
        h + 120,
        0,
        wash(y, h, ["#555457", "#323236", "#1d1d20"][layer], "#0b0b0d"),
      );
      for (let k = 0; k < h / 13; k++)
        for (let l = 0; l < step / 11 - 1; l++)
          if (Math.sin(j * 49 + k * 3 + l * 5) > 0.01)
            box(
              x + 6 + l * 11,
              y + 7 + k * 13,
              5,
              6,
              0,
              k % 4 ? "#fff4" : "#fff9",
            );
    }
  }
}
function pin(x, y, label, t) {
  for (let k = 1; k < 4; k++)
    oval(x, y, k * 27 + t * 10, k * 12 + t * 5, null, "#fff7", 2);
  glow(x, y, 80, 0.45);
  stage(x, y - 56, 1, () => {
    path([-24, 13, 0, 54, 24, 13], paper);
    oval(0, 0, 28, 28, paper);
    oval(0, 0, 11, 11, ink);
  });
  if (label) text(label, x, y - 110, 21);
}
function ambulance(x, y, s) {
  stage(x, y, s, () => {
    oval(0, 28, 80, 7, "#0009");
    box(-65, -39, 82, 57, 5, wash(-39, 57, paper, "#a7a6a2"), paper);
    path([17, -27, 42, -27, 59, -3, 69, 1, 69, 18, 17, 18], paper);
    path([23, -22, 40, -22, 52, -5, 23, -5], ink);
    box(-44, -15, 34, 10, 1, ink);
    box(-32, -27, 10, 34, 1, ink);
    for (const a of [-38, 42]) {
      oval(a, 18, 14, 14, ink, steel, 2);
      oval(a, 18, 6, 6, steel);
    }
    box(22, -34, 12, 7, 2, paper);
    glow(28, -33, 25, 0.9);
    glow(70, 8, 38, 0.6);
  });
}
function map(t) {
  for (let y = -6; y <= 7; y++)
    for (let x = -8; x <= 8; x++) {
      if (x === 0) continue;
      const left = 480 + x * 83 + y * 26 - 38,
        top = 265 + y * 51;
      box(left, top, 72, 41, 4, wash(top, 41, "#454549", "#212122"), "#7776");
      for (let k = 0; k < 4; k++)
        box(
          left + 6 + k * 16,
          top + 6,
          10,
          15 + 8 * Math.cos(x * k + y),
          1,
          "#ffffff1a",
        );
    }
  path([284, -120, 684, 665], null, "#86868a", 54);
  path([284, -120, 684, 665], null, "#15151a", 51);
  for (let i = 0; i < 60; i++) {
    let y = ((i * 17 + 35 * t) % 600) - 40;
    path(
      [
        405 + Math.sin(i * i) * 15 + 0.51 * y,
        y,
        409 + Math.sin(i * i) * 15 + 0.51 * y,
        y + 7,
      ],
      null,
      "#fff5",
      1,
    );
  }
  for (const y of [208, 360]) {
    box(480 + 0.51 * (y - 265) - 65, y - 8, 130, 17, 1, "#4b4b50", steel);
  }
}
function windowFrame(x, y, w, h, title) {
  box(x, y + 10, w, h, 18, "#0008");
  box(x, y, w, h, 18, wash(y, h, "#39393c", "#131315"), "#bdbab4", 2);
  for (let i = 0; i < 3; i++)
    oval(x + 23 + i * 14, y + 22, 4, 4, i === 0 ? paper : "#999");
  text(title, x + w / 2, y + 24, 17, paper, 500, "monospace");
  path([x, y + 45, x + w, y + 45], null, "#ffffff40");
}
function disk(x, y, s) {
  stage(x, y, s, () => {
    for (let i = 2; i >= 0; i--) {
      let a = i * 28 - 39;
      box(-67, a, 134, 30, 2, wash(a, 30, "#aaa9a5", "#454548"));
      oval(0, a + 30, 67, 16, "#454548", steel);
      oval(0, a, 67, 16, i ? "#777" : paper, paper);
      oval(44, a + 20, 3, 3, paper);
    }
  });
}
function quake(i, t) {
  if (i === 0) {
    city(t);
    const shock = ease(t * 3);
    path(
      Array.from({ length: 350 }, (_, j) => [
        j * 3,
        169 +
          Math.sin(j * 1.4) *
            Math.cos(j * 5) *
            83 *
            Math.exp(-(((j - 65 - 195 * t) / 25) ** 2)),
      ]).flat(),
      null,
      paper,
      3,
    );
    box(-200, 408, 1400, 140, 0, ink);
    path([-200, 414, 1200, 414], null, steel, 2);
    ambulance(50 + 275 * shock, 385, 1.35);
    ambulance(295 + 270 * shock, 385, 1.35);
  } else {
    const n = ease(t);
    stage(i === 1 ? -130 * n : 0, 0, 1, () => {
      map(t);
      if (i === 1) {
        pin(675, 261, "WAITING", t);
        return;
      }
      for (const [x, y] of [
        [297, 198],
        [658, 306],
      ]) {
        const grow = i === 2 ? 0.3 + 0.7 * ease(t * 2.5) : 1;
        oval(x, y, 134 * grow, 87 * grow, "#fff2", "#fffc", 2);
        for (let k = 1; k < 9; k++) {
          const a = x + 89 * grow * Math.sin(k * 21),
            b = y + 44 * grow * Math.cos(k * 15);
          oval(a, b, 6, 6, paper);
          glow(a, b, 19, 0.7);
        }
      }
      if (i === 2) {
        pin(297, 198, "", t);
        pin(658, 306, "", 1 - t);
      }
      if (i === 4) {
        path([205, 360, 521, 360, 672, 360, 672, 296], null, paper, 4);
        path([205, 360, 205, 207, 289, 207], null, paper, 4);
        ambulance(
          205 + 87 * ease((t - 0.56) * 3),
          360 - 153 * ease(t * 1.8),
          0.81,
        );
        ambulance(
          255 + 416 * ease(t * 1.34),
          360 - 60 * ease((t - 0.75) * 4),
          0.81,
        );
        text("TEAM A", 266, 115, 24);
        text("TEAM B", 685, 216, 24);
      }
    });
    if (i === 3) {
      box(-800, -500, 2600, 1600, 0, "#0009");
      windowFrame(205, 94, 550, 312, "OPERATOR REVIEW");
      text("Suggested warning", 480, 202, 35);
      text("Move away from damaged buildings.", 480, 254, 24, "#ddd", 400);
      box(368, 307, 224, 58, 29, paper);
      text(t > 0.63 ? "Reviewed" : "Review", 480, 338, 24, ink);
    }
  }
}
function train(x, y, s) {
  stage(x, y, s, () => {
    for (let k = 0; k < 3; k++) {
      const left = k * 420;
      box(
        left,
        -132,
        414,
        141,
        12,
        wash(-132, 141, paper, "#888", "#deddd8", "#505052"),
        "#b9b9b7",
        2,
      );
      box(left, -107, 414, 58, 0, "#181819");
      for (let j = 0; j < 6; j++)
        box(
          left + 14 + j * 66,
          -100,
          54,
          40,
          4,
          wash(-100, 40, "#fffa", "#777"),
        );
      box(left + 163, -116, 71, 119, 4, "#343437", steel);
      for (let j = 0; j < 2; j++)
        box(left + 169 + j * 32, -102, 26, 48, 2, "#b9b7b2");
      for (let j of [43, 342]) oval(left + j, 15, 17, 17, ink, steel);
    }
    glow(0, -19, 65, 0.65);
  });
}
function timetable(x, y, s, done) {
  stage(x, y, s, () => {
    windowFrame(-265, -157, 530, 314, "DEPARTURES");
    text("Last train home", 0, -55, 37);
    if (done) {
      text("23 : 58", 0, 21, 74, paper, 650, "monospace");
      text("PLATFORM   02", 0, 105, 22, steel, 600, "monospace");
    } else {
      box(-107, 1, 214, 60, 30, paper);
      text("Check times", 0, 31, 24, ink);
    }
  });
}
function tunnel(t) {
  for (let i = 0; i < 16; i++) {
    const z = (i + t * 4) % 16,
      k = 19 * Math.exp(z * 0.275);
    box(
      480 - k,
      250 - k * 0.58,
      k * 2,
      k * 1.16,
      k * 0.08,
      null,
      "#ffffff34",
      2,
    );
  }
  for (let v of [-1, 1])
    for (let u of [-1, 1])
      path([480, 250, 480 + u * 990, 250 + v * 574], null, "#fff4", 2);
  glow(480, 250, 220, 0.66);
}
function letter(x, y, s) {
  stage(x, y, s, () => {
    box(-74, -48, 148, 96, 8, wash(-48, 96, paper, "#aaa"), paper);
    path([-70, 45, 0, -4, 70, 45], null, "#555", 2);
    path([-74, -44, 0, 17, 74, -44], paper, "#333", 3);
  });
}
function web(i, t) {
  if (i === 0 || i === 5) {
    city(t);
    box(-320, 419, 1800, 140, 0, ink);
    for (let j = 0; j < 2; j++)
      path([-300, 416 + j * 21, 1250, 416 + j * 21], null, steel, 3);
    train(240 - 280 * ease(t), 377, 1.18);
    if (i === 0) {
      timetable(444, 230, 1.1, false);
      const tap = ease((t - 0.3) * 2.2);
      oval(
        445,
        265,
        7 + tap * 80,
        7 + tap * 80,
        null,
        "rgba(255,255,255," + (1 - tap) + ")",
        3,
      );
      path(
        [
          446, 265, 446, 310, 457, 300, 469, 324, 479, 318, 467, 295, 481, 293,
          446, 265,
        ],
        ink,
        paper,
        2,
      );
    } else {
      box(318, 78, 324, 110, 8, ink, steel);
      text("23:58", 480, 136, 73, paper, 700, "monospace");
      glow(339, 181, 63, 0.27);
    }
  } else if (i === 1) {
    tunnel(t);
    const k = ease(t);
    letter(480, 250, 2.48 - 2.34 * k);
  } else if (i === 2) {
    for (let j = 0; j < 3; j++) {
      const y = 113 + 90 * j;
      box(276, y, 408, 75, 9, wash(y, 75, "#ddd", "#78787a", "#414144"), paper);
      for (let k = 0; k < 25; k++) box(300 + 7 * k, y + 22, 3, 31, 1, ink);
      for (let k = 0; k < 4; k++)
        oval(579 + 23 * k, y + 38, 5, 5, k === j ? paper : ink);
      glow(579 + 23 * j, y + 38, 19 + 6 * Math.sin(t * 8), 0.85);
      const pulse = (t * 3 + j / 3) % 1;
      box(300 + 156 * pulse, y + 21, 6, 33, 2, paper);
      glow(303 + 156 * pulse, y + 38, 31, 0.78);
    }
    text("Webserv", 480, 425, 38);
  } else if (i === 3) {
    const parts = ["GET", "/trains", "HTTP/1.1"];
    text("One request", 480, 114, 35);
    parts.forEach((word, j) => {
      const y = 242 + Math.cos(j * 3) * (1 - ease(t * 2)) * 112;
      box(148 + j * 224, y - 45, 215, 90, 7, paper);
      text(word, 255 + j * 224, y, 32, ink, 600, "monospace");
    });
    if (t > 0.54) {
      text("Complete and valid", 480, 364, 29);
      path([304, 327, 304 + 349 * ease((t - 0.54) * 4), 327], null, paper, 2);
    }
  } else {
    tunnel(1 - t);
    const k = ease((t - 0.12) * 1.5);
    letter(480, 310, 2.2 - 2 * k);
    if (k > 0.01) timetable(480, 295 - 60 * k, k, true);
  }
}
function bot(x, y, s, t) {
  stage(x, y, s, () => {
    path([0, -64, -13, -111], null, steel, 9);
    oval(-13, -111, 10, 10, paper);
    glow(-13, -111, 40, 0.68);
    for (const j of [-1, 1])
      stage(
        107 * j,
        -8,
        j,
        () => {
          path(
            [0, 0, 72, -41, 29, 38, 1, 48],
            wash(-41, 93, paper, "#646468"),
            paper,
            2,
          );
          path([0, 13, 70, -40, 14, 29], null, "#555", 3);
        },
        0.08 * Math.sin(t * 11),
      );
    box(
      -112,
      -79,
      224,
      158,
      74,
      wash(-79, 158, paper, "#76767a", "#deddd8"),
      paper,
      2,
    );
    box(-94, -62, 188, 126, 59, wash(-62, 126, "#333", ink, "#080808"), ink, 2);
    for (const j of [-1, 1]) {
      const eye = 23 - 19 * Math.exp(-(((t - 0.53) / 0.023) ** 2));
      oval(j * 39 + Math.sin(t * 6) * 6, -7, 11, eye, paper);
      glow(j * 39, -7, 40, 0.25);
    }
    g.beginPath();
    g.arc(0, 17, 20, 0.25, Math.PI - 0.25);
    paint(null, paper, 3);
  });
}
function filmCard(x, y, s, angle, n) {
  stage(
    x,
    y,
    s,
    () => {
      box(
        -100,
        -139,
        200,
        278,
        5,
        wash(-139, 278, "#525257", "#0c0c10"),
        paper,
        2,
      );
      for (let j = 1; j < 60; j++)
        oval(Math.sin(j * 121) * 90, Math.cos(j * 4) * 100 - 24, 1, 1, paper);
      if (n === 1) {
        glow(0, -25, 104, 0.55);
        oval(0, -25, 57, 57, wash(-82, 115, paper, "#444", "#111"), paper);
        stage(0, -23, 1, () => oval(0, 0, 89, 13, null, paper, 5), -0.35);
      } else
        for (let j = 0; j < 6; j++)
          path(
            [-90 + j * 24, 76, -54 + j * 24, -90 + j * 14, -15 + j * 19, 76],
            wash(-93, 170, paper, ink),
          );
      text(
        ["QUIET PEAKS", "ORBIT", "NORTH"][n],
        0,
        104,
        n === 0 ? 20 : 27,
        paper,
        650,
      );
    },
    angle,
  );
}
function bubble(x, y, w, title, light) {
  box(x, y, w, 66, 33, light ? paper : "#29292d", "#999");
  text(title, x + w / 2, y + 33, 27, light ? ink : paper, 520);
}
function chat(i, t) {
  if (i === 0) {
    windowFrame(174, 45, 612, 410, "FRIDAY  /  GROUP CHAT");
    bubble(208, 121, 287, "Movie tonight?", false);
    if (t > 0.13) bubble(427, 206, 325, "What do we watch?", true);
    if (t > 0.4) bubble(209, 294, 250, "No clue.", false);
    for (let j = 0; j < 3; j++)
      oval(636 + j * 21, 396 + 5 * Math.sin(t * 15 + j), 6, 6, paper);
  } else if (i === 1 || i === 2) {
    glow(480, 245, 300, 0.3);
    bot(480, 214 + 11 * Math.sin(t * 6), i === 1 ? 1.38 : 1, t);
    if (i === 1) text("Movie night assistant", 480, 391, 35);
    else bubble(252, 349, 456, "Find us a sci-fi movie", true);
  } else if (i === 3) {
    for (const j of [0, 2, 1]) {
      const shift = (j - 1) * 240;
      filmCard(
        480 + shift + 100 * (1 - ease(t * 2)),
        247 + (j === 1 ? -26 : 0),
        j === 1 ? 1 + 0.22 * ease(t * 2) : 0.9,
        (j - 1) * 0.14,
        j,
      );
    }
    text("SCIENCE FICTION", 480, 438, 22, paper, 550, "monospace");
  } else {
    let k = ease((t - 0.45) * 4);
    filmCard(319, 243, 1.23, -0.12, 1);
    bot(640, 157, 0.77, t);
    bubble(481, 263, 331, "Try Orbit tonight!", true);
    text(k < 0.5 ? "Group chat" : "Private reply", 645, 381, 25);
    for (let j = -1; j <= 1; j++)
      if (!j || k < 0.5) {
        oval(646 + 46 * j, 421, 9, 9, paper);
        box(631 + 46 * j, 433, 30, 14, 7, paper);
      }
  }
}
function croissant(x, y, s) {
  stage(x, y, s, () => {
    for (const j of [-3, 3, -2, 2, -1, 1, 0]) {
      stage(
        j * 22,
        4 * j * j,
        1,
        () => {
          const w = 26 - Math.abs(j) * 4,
            h = 39 - Math.abs(j) * 6;
          g.beginPath();
          g.moveTo(-w, -h * 0.8);
          g.quadraticCurveTo(0, -h * 1.4, w, -h * 0.8);
          g.quadraticCurveTo(w * 0.97, h * 0.49, 0, h);
          g.quadraticCurveTo(-w * 0.97, h * 0.49, -w, -h * 0.8);
          paint(wash(-h, 2 * h, paper, "#878582", "#3a3939"), "#383838", 1.5);
        },
        Math.atan(0.33 * j),
      );
    }
  });
}
function bakery(i, t) {
  if (i === 0 || i === 5) {
    box(162, 70, 636, 361, 4, wash(70, 360, "#343437", "#141416"), steel, 2);
    for (let j = 0; j < 11; j++) {
      const x = 128 + j * 64;
      const c = j % 2 ? ink : paper;
      path(
        [x + (5 - j) * 6, 54, x + 64 + (4 - j) * 6, 54, x + 64, 136, x, 136],
        c,
        steel,
      );
      g.beginPath();
      g.arc(x + 32, 136, 32, 0, Math.PI);
      paint(c, steel);
    }
    box(223, 201, 230, 230, 2, "#141417", steel, 3);
    box(241, 215, 194, 117, 3, wash(215, 110, "#333", "#222"), "#888");
    oval(421, 365, 6, 6, paper);
    text(i ? "OPEN" : "BAKERY", 338, 274, 27);
    box(501, 198, 244, 201, 4, "#111", steel, 3);
    text("Tomorrow’s menu", 623, 231, 23);
    croissant(622, 281, 0.8);
    text("Croissants", 622, 365, 24);
    glow(602, 234, 185, 0.15 + 0.06 * t);
    path([112, 432, 848, 432], null, steel, 3);
  } else if (i === 1) {
    windowFrame(211, 70, 538, 365, "BAKERY");
    g.beginPath();
    g.arc(480, 237, 65, t * 6, t * 6 + 4.7);
    paint(null, paper, 8);
    text("Restarting…", 480, 361, 33);
  } else {
    const lifted = ease((t - 0.17) * 2.4);
    for (let j = 0; j < 3; j++) {
      const y =
        i === 2
          ? 240 - (1 - ease(t * 2 - j * 0.28)) * 240
          : i === 4
            ? 188 - 112 * Math.sin(lifted * Math.PI) * (j === 2 ? 1 : 0)
            : 219;
      const x = 235 + j * 245;
      const active = i !== 3 || Math.min(2, Math.floor(t * 3)) === j;
      stage(x, y, active ? 1 : 0.88, () => {
        if (active) glow(0, 0, 170, 0.26);
        path(
          [-100, -62, -57, -105, 137, -105, 100, -62],
          wash(-105, 43, "#939396", "#46464a"),
          steel,
          2,
        );
        path(
          [100, -62, 137, -105, 137, 60, 100, 107],
          wash(-105, 210, "#505057", "#161619"),
          steel,
        );
        box(
          -100,
          -62,
          200,
          169,
          3,
          wash(-62, 170, "#424246", "#181819"),
          active ? paper : steel,
          2,
        );
        if (j === 0) {
          oval(0, -15, 24, 24, paper);
          box(-43, 15, 86, 31, 16, paper);
        } else if (j === 1) {
          box(-40, -37, 80, 87, 2, paper);
          for (let l = 0; l < 4; l++)
            box(-28, -19 + l * 15, l === 3 ? 30 : 54, 5, 1, ink);
        } else disk(0, -3, 0.59);
        text(["Visitors", "Pages", "Posts"][j], 0, 78, 24);
      });
    }
    if (i === 4) {
      box(107, 352, 749, 69, 6, paper);
      text("Saved files", 417, 387, 29, ink);
      croissant(583, 384, 0.56);
    } else if (i === 3) text("One website. Three jobs.", 480, 407, 31);
  }
}
const scenes = {
  geodispatch: quake,
  webserv: web,
  "ft-irc": chat,
  inception: bakery,
};
export function draw(context, slug, index, t) {
  g = context;
  const { width, height } = g.canvas;
  const portrait = height > width * 0.8;
  const shotWidth =
    slug === "ft-irc" ? 795 : slug === "webserv" && index !== 3 ? 794 : 906;
  const size = Math.min(width / (portrait ? shotWidth : 946), height / 502);
  g.save();
  g.fillStyle = "#0b0b0c";
  g.fillRect(0, 0, width, height);
  g.translate(width / 2, height / 2);
  g.scale(size, size);
  g.translate(-480, -250);
  g.lineCap = "round";
  g.lineJoin = "round";
  glow(480, 220, 496, 0.12);
  stars(t);
  // A short camera move bridges the cut, then settles for the spoken line.
  const enter = 1 - ease(t * 7),
    exit = ease((t - 0.89) * 9);
  const push =
    (index % 2 === 0 ? 1 + 0.083 * t : 1.08 - 0.08 * t) +
    0.095 * enter +
    0.07 * exit;
  stage(
    480,
    250,
    push,
    () => {
      g.translate(-480, -250);
      scenes[slug](index, t);
    },
    (index % 2 ? 1 : -1) * 0.017 * (1 - t),
  );
  // Feather the artwork into the surrounding dark page.
  const shade = g.createLinearGradient(0, 0, 0, 500);
  shade.addColorStop(0, "#0b0b0c");
  shade.addColorStop(0.12, "#0b0b0c00");
  shade.addColorStop(0.86, "#0b0b0c00");
  shade.addColorStop(1, "#0b0b0c");
  box(-2000, 0, 5000, 500, 0, shade);
  box(-2000, -2500, 5000, 2500, 0, "#0b0b0c");
  box(-2000, 500, 5000, 2500, 0, "#0b0b0c");
  const vignette = g.createLinearGradient(0, 0, 960, 0);
  vignette.addColorStop(0, "#0b0b0c");
  vignette.addColorStop(0.17, "#0b0b0c00");
  vignette.addColorStop(0.83, "#0b0b0c00");
  vignette.addColorStop(1, "#0b0b0c");
  box(0, 0, 960, 500, 0, vignette);
  box(-2000, 0, 2000, 500, 0, "#0b0b0c");
  box(960, 0, 2000, 500, 0, "#0b0b0c");
  g.restore();
}
