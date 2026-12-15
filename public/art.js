// Original scalable illustrations for the starter cards and offline palette studies.
export function art(n, variant = 0) {
  let seed = 42;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const repeat = (k, f) => Array.from({ length: k }, (_, i) => f(i)).join("");
  const path = (d, c) => `<path d="${d}" fill="${c}"/>`;
  const circle = (x, y, r, c) =>
    `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`;
  const grad = (id, colors, x = 0) =>
    `<linearGradient id="${id}" x2="${x}" y2="${1 - x}">${colors.map((c, i) => `<stop offset="${i / (colors.length - 1)}" stop-color="${c}"/>`).join("")}</linearGradient>`;
  let body = "";
  if (n === 0) {
    body =
      grad("sky", ["#887eb0", "#ffc1a7", "#ffd6a6", "#ed9589"]) +
      '<rect width="600" height="400" fill="url(#sky)"/>' +
      circle(365, 163, 63, "#fff1ba");
    body += ["#bf8298", "#966789", "#604d78", "#352e52"]
      .map((c, j) => {
        let y = 190 + j * 37;
        return path(
          "M0 400 L0 " +
            y +
            repeat(
              121,
              (i) =>
                " L" +
                i * 5 +
                " " +
                (y +
                  Math.sin(i / 17 + j * 3) * 33 +
                  Math.cos(i / 6) * 8 +
                  rnd() * 4),
            ) +
            " V400Z",
          c,
        );
      })
      .join("");
    body +=
      path("M0 262 Q148 253 347 261 T600 259V400H0Z", "url(#sky)") +
      repeat(95, (i) =>
        path(
          "M" +
            (360 + rnd() * 94 - 47) +
            " " +
            (264 + i * 1.4) +
            "h" +
            rnd() * 52 +
            "l-21 2Z",
          "#ffc99e",
        ),
      ) +
      path(
        "M0 208L194 302L285 324L0 356ZM600 281L420 338L287 400H600Z",
        "#302844",
      );
    body += repeat(85, (i) => {
      let x = i < 50 ? rnd() * 210 : 442 + rnd() * 158,
        y = x < 220 ? 242 + x * 0.46 : 354 - (x - 442) * 0.28,
        h = (rnd() + 0.25) * (x < 220 ? 210 - x : x - 442) * 0.8;
      return repeat(5, (j) =>
        path(
          `M${x} ${y - h + j * h * 0.15}l${h * (0.05 + j * 0.017)} ${h * 0.4}h-${h * (0.1 + j * 0.034)}Z`,
          "#302844",
        ),
      );
    });
    body += repeat(
      5,
      (i) =>
        `<path d="M${170 + i * 22} ${115 + Math.sin(i) * 18}q7 -2 11 6q3 -8 12 -9" stroke="#432f4c" stroke-width="2" fill="none"/>`,
    );
  } else if (n === 1) {
    body =
      grad("bg", ["#bd775e", "#ffcbb1", "#fed6b9", "#de9678"], 1) +
      grad(
        "glass",
        [
          "#8e4131",
          "#ffdbba",
          "#ba5b40",
          "#ffa16d",
          "#ffd6ab",
          "#f78857",
          "#893c32",
          "#ffc7a1",
        ],
        1,
      ) +
      grad("cap", ["#231411", "#624033", "#211716", "#140f10"], 1) +
      `<rect width="600" height="400" fill="url(#bg)"/><g opacity=".22" filter="url(#blur)" fill="#813528"><path d="M0 0H385L0 257ZM600 391L212 336L310 307L600 322Z"/>${repeat(9, (i) => `<ellipse cx="${490 + i * 20}" cy="${i * 27}" rx="140" ry="13" transform="rotate(-34 ${490 + i * 20} ${i * 27})"/>`)}</g>
 <g transform="rotate(-10 300 200)"><rect x="265" y="87" width="70" height="64" fill="url(#glass)"/><rect x="246" y="43" width="108" height="75" rx="12" fill="url(#cap)"/>
 <rect x="194" y="137" width="212" height="213" rx="31" fill="url(#glass)" stroke="#ffdfc4" stroke-width="4"/>
 <rect x="208" y="152" width="184" height="179" rx="24" fill="#e77239" fill-opacity=".49" stroke="#9f4a2a" stroke-width="4"/>
 <rect x="222" y="181" width="156" height="119" fill="#fff1da"/>
 <g fill="#38251d" text-anchor="middle" x="300"><text x="300" y="241" font-size="33" letter-spacing="4">SOLA</text><text x="300" y="266" font-size="10" letter-spacing="2">EAU DE PARFUM</text></g></g>`;
  } else {
    body =
      '<rect width="600" height="400" fill="#b4c9ae"/>' +
      path("M120 400V195a180 180 0 0 1 360 0V400Z", "#f6ebc8");
    body += repeat(
      13,
      (i) =>
        `<g transform="translate(${[160, 365, 295][i % 3]} ${[222, 272, 116][i % 3]}) rotate(${i * 137})">${path("M0 0Q90 -102 192 0Q90 85 0 0", i % 2 ? "#1d5141" : "#427451")}${path("M0 0L155 -4L28 4Z", "#abc288")}</g>`,
    );
    body += [
      [188, 228, -32],
      [372, 281, 27],
      [304, 115, 17],
    ]
      .map(
        ([x, y, r]) =>
          `<g transform="translate(${x} ${y}) rotate(${r})">${path("M-97 0Q-97 -14 -85 -15C-65 -98 64 -92 86 -14Q109 0 86 12C55 95 -64 92 -85 14Q-96 14 -97 0", "#ffbe23")}${path("M-85 14Q10 90 86 12C55 95 -64 92 -85 14", "#ed7919")}${repeat(55, () => circle(rnd() * 100 - 54, rnd() * 54 - 42, rnd() * 2.5, "#ffed91"))}</g>`,
      )
      .join("");
  }
  return (
    "data:image/svg+xml;charset=utf-8," +
    encodeURIComponent(
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 400" width="1200" height="800"><defs><filter id="blur"><feGaussianBlur stdDeviation="9"/></filter><filter id="grain"><feTurbulence baseFrequency=".65" numOctaves="3" stitchTiles="stitch"/></filter></defs><g style="filter:hue-rotate(${variant}deg)">${body}</g><rect width="100%" height="100%" filter="url(#grain)" opacity=".24" style="mix-blend-mode:multiply"/></svg>`,
    )
  );
}
