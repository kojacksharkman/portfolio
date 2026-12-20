// Small, self-contained vector illustrations. The reader and phone layout
// share the same image source, including gradients and perspective.
(() => {
  const ramps = {
    face: ["#fff", "#b5b5b5"],
    side: ["#919191", "#333"],
    dark: ["#444", "#0a0a0a"],
    glass: ["#575757", "#141414", "#292929"],
    metal: ["#303030", "#989898", "#f6f6f6", "#959595", "#454545", "#111"],
    rim: ["#aaa", "#fff", "#777"],
  };
  const gradients = Object.entries(ramps)
    .map(
      ([id, colors]) =>
        `<linearGradient id="${id}" x2="100%" y2="${id === "metal" ? 0 : 100}%">${colors.map((c, i) => `<stop offset="${i / (colors.length - 1)}" stop-color="${c}"/>`).join("")}</linearGradient>`,
    )
    .join("");
  const draw = (d, fill = "face", stroke = "none", width = 1) =>
    `<path d="${d}" fill="${ramps[fill] ? "url(#" + fill + ")" : fill}" stroke="${stroke}" stroke-width="${width}"/>`;
  const line = (d, stroke = "#fafafa", w = 4) => draw(d, "none", stroke, w);
  const group = (transform, body) => `<g transform="${transform}">${body}</g>`;
  const circle = (x, y, r, c) =>
    `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`;
  const repeat = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).join("");
  const tile = (x, y, w, h, thickness, face = "face") =>
    group(
      `translate(${x} ${y})`,
      draw(`M${-w} 0l${w} ${h}v${thickness}l${-w} ${-h}Z`, "side") +
        draw(`M0 ${h}l${w} ${-h}v${thickness}l${-w} ${h}Z`, "dark") +
        draw(`M${-w} 0 0 ${-h} ${w} 0 0 ${h}Z`, face, "#eee", 1.3),
    );
  const panel = (x, y, w, h, fill, r = 9) =>
    `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="url(#${fill})"/>`;
  const device = (body) =>
    group(
      "translate(190 142) skewY(-11)",
      panel(-121, -74, 254, 164, "metal", 12) +
        panel(-128, -80, 254, 164, "rim", 12) +
        panel(-123, -75, 244, 154, "glass", 8) +
        body,
    );
  const graph =
    line(
      "M-104 35 -76 12 -53 26 -19 -24 7 15 27 -2 52 10 72 -39 101 -16",
      "#fff",
      4,
    ) + circle(72, -39, 6, "white");
  const bars = repeat(9, (i) =>
    draw(
      `M${i * 23 - 100} 56v-${[22, 28, 66, 52, 62, 80, 40, 60, 92][i]}h13V56Z`,
      "face",
    ),
  );
  const screen = (content) =>
    tile(190, 251, 73, 23, 6) +
    draw("M158 244l9-71 41-12 9 76-32 12Z", "metal") +
    device(content);
  const cylinder = (y) =>
    draw(`M95 ${y}a95 30 0 0 0 190 0v43a95 30 0 0 1-190 0Z`, "metal") +
    `<ellipse cx="190" cy="${y}" rx="95" ry="30" fill="url(#face)" stroke="#fff" stroke-width="2"/>` +
    circle(260, y + 41, 3, "white");
  const database = cylinder(188) + cylinder(130) + cylinder(72);
  const lock = (x, y) =>
    group(
      `translate(${x} ${y}) skewY(-9)`,
      line("M-23 0V-20a23 23 0 0 1 46 0V0", "#111", 14) +
        line("M-23 0V-20a23 23 0 0 1 46 0V0", "#eee", 8) +
        panel(-39, -6, 83, 66, "metal") +
        panel(-44, -9, 83, 66, "dark") +
        circle(-3, 18, 8, "white") +
        line("M-3 20v15", "white", 6),
    );
  const sheet = (x, y, body) =>
    group(
      `translate(${x} ${y}) skewY(-13)`,
      panel(-72, -95, 153, 198, "metal") +
        panel(-76, -98, 151, 196, "face") +
        body,
    );
  const rows = repeat(6, (i) =>
    line(`M-52 ${-60 + i * 22}h${[45, 104, 87, 94, 64, 98][i]}`, "#363636", 6),
  );
  const packet =
    draw("M-57 -37H57V37H-57Z", "dark") +
    line("M-55 -34 0 8 55 -34M-55 34 -19 -6 M55 34 19 -6", "#ddd", 3);
  const check = line("M-28 0 -7 21 31 -24", "white", 9);
  const router = (n) =>
    repeat(n, (i) => {
      const angle = (2 * Math.PI * i) / n - 1.8,
        x = 190 + 116 * Math.cos(angle),
        y = 150 + 80 * Math.sin(angle);
      return (
        line(`M190 146L${x} ${y}`, "#444", 5) + tile(x, y - 10, 31, 14, 19)
      );
    }) +
    tile(190, 132, 56, 27, 30, "dark") +
    tile(190, 122, 29, 14, 8);
  const chat = (x, y, color) =>
    group(
      `translate(${x} ${y}) skewY(-12)`,
      draw("M-86 -50H86V48H-26L-57 77V48H-86Z", "metal") +
        draw("M-96 -55H76V44H-35L-65 73V44H-96Z", color) +
        repeat(3, (i) =>
          circle(-45 + i * 35, -7, 9, color === "face" ? "#292929" : "white"),
        ),
    );
  const rack = repeat(
    3,
    (i) =>
      tile(190, 192 - i * 56, 127, 54, 37) +
      repeat(8, (j) =>
        line(`M${81 + j * 8} ${210 - i * 56 + j * 3.38}v13`, "#202020", 4),
      ) +
      circle(291, 222 - i * 56, 4, "white"),
  );
  const art = {
    terrain:
      repeat(4, (i) =>
        tile(190, 199 - i * 25, 142, 65, 7, i === 3 ? "face" : "dark"),
      ) +
      group(
        "translate(190 46)",
        draw("M0 85Q-36 42 -36 20a36 36 0 1 1 72 0Q36 42 0 85Z", "dark") +
          circle(0, 19, 13, "white"),
      ),
    coordination: router(5),
    metrics: screen(
      repeat(5, (i) => line(`M-105 ${i * 23 - 46}H105`, "#555", 1)) + graph,
    ),
    logs: sheet(126, 173, rows) + sheet(185, 149, rows) + sheet(243, 125, rows),
    recovery:
      database +
      group(
        "translate(277 204)",
        circle(0, 0, 46, "#181818") +
          line("M-25 -5A25 25 0 1 1-19 16M-26 -21l1 18 17 -3", "white", 5),
      ),
    health:
      tile(190, 216, 130, 54, 22) +
      group(
        "translate(190 141) skewY(-10)",
        draw("M-87 -59 0 -99 87 -59V0Q87 73 0 107Q-87 73 -87 0Z", "metal") +
          draw("M-76 -55 0 -88 76 -55V0Q76 60 0 96Q-76 60 -76 0Z", "dark") +
          line("M-60 7h30l16 -35 22 65 17 -30h34", "white", 6),
      ),
    input: repeat(3, (i) =>
      group(
        `translate(${95 + i * 93} ${200 - i * 47}) skewY(-10)`,
        panel(-65, -43, 133, 91, "metal") + packet,
      ),
    ),
    parser:
      sheet(149, 165, rows) +
      sheet(
        227,
        131,
        line("M-13 -39 -48 0 -13 39M13 -39 48 0 13 39", "#181818", 9),
      ),
    validator:
      sheet(178, 148, rows) +
      group("translate(244 202)", circle(0, 0, 51, "#161616") + check),
    serializer:
      sheet(225, 123, rows) +
      sheet(166, 156, rows) +
      group("translate(148 202) skewY(-13) scale(1.18)", packet),
    output:
      group(
        "translate(180 155) skewY(-13) scale(1.75)",
        panel(-61, -40, 125, 85, "metal") + packet,
      ) +
      group(
        "translate(268 195)",
        circle(0, 0, 44, "#fff") +
          line("M-20 0H20 M4 -17 21 0 4 17", "#181818", 6),
      ),
    bot:
      line("M192 100V46", "#222", 7) +
      circle(192, 45, 13, "#161616") +
      device(
        panel(-91, -51, 182, 94, "dark", 36) +
          circle(-43, -9, 14, "white") +
          circle(43, -9, 14, "white") +
          line("M-20 56H20", "white", 4),
      ),
    public: chat(149, 112, "face") + chat(244, 180, "dark"),
    private: chat(172, 139, "face") + lock(250, 179),
    commands: device(line("M-77 -32 -35 0 -77 32 M-14 35H67", "#fff", 10)),
    store:
      tile(190, 216, 141, 56, 15) +
      repeat(6, (i) =>
        group(
          `translate(${95 + i * 33} ${217 - i * 5}) skewY(-12)`,
          panel(0, -148, 35, 165, i % 2 ? "side" : "dark", 3) +
            line("M8 -129h18M8 -118h18M8 -2h18", "#ddd", 3),
        ),
      ),
    nginx: rack + lock(258, 178),
    wordpress: screen(
      line("M-102 -47H102", "#eee", 3) +
        repeat(3, (i) => circle(-94 + i * 12, -60, 3, "#ddd")) +
        panel(-100, -30, 64, 89, "face", 2) +
        repeat(4, (i) =>
          line(`M-18 ${i * 22 - 25}h${i === 3 ? 60 : 110}`, "#ccc", 6),
        ),
    ),
    mariadb: database,
    adminer:
      database +
      group(
        "translate(245 180)",
        line("M37 34l46 46", "#171717", 18) +
          circle(0, 0, 53, "#141414") +
          circle(0, 0, 44, "#eee") +
          line("M-30 -16h60M-30 0h60M-30 16h60M-8 -31v62", "#222", 4),
      ),
    portainer: screen(bars),
    network: router(6),
    volumes: rack,
  };
  globalThis.componentImage = (id) =>
    "data:image/svg+xml;charset=utf-8," +
    encodeURIComponent(
      `<svg xmlns="http://www.w3.org/2000/svg" width="380" height="300" viewBox="0 0 380 300" fill="none" stroke-linecap="round" stroke-linejoin="round"><defs>${gradients}</defs>${art[id]}</svg>`,
    );
})();
