const TEXTURE_LENGTH = 1280;
const TEXTURE_WIDTH = 80;
const INK = "#232323";

const SKINS = (() => {
  const L = TEXTURE_LENGTH;
  const W = TEXTURE_WIDTH;
  let seed = 1;
  const random = (from = 0, to = 1) => {
    seed = seed * 16807 % 2147483647;
    return from + seed / 2147483647 * (to - from);
  };
  const pick = items => items[Math.floor(random(0, items.length))];

  const looped = (c, draw) => {
    for (const shift of [-L, 0, L]) {
      c.save();
      c.translate(shift, 0);
      draw();
      c.restore();
    }
  };

  const fill = (c, colors) => {
    const gradient = c.createLinearGradient(0, 0, 0, W);
    colors.forEach((color, i) => gradient.addColorStop(colors.length === 1 ? 0 : i / (colors.length - 1), color));
    c.fillStyle = gradient;
    c.fillRect(0, 0, L, W);
  };

  const flow = (c, colors, repeats = 1) => {
    const gradient = c.createLinearGradient(0, 0, L, 0);
    const count = colors.length * repeats;
    for (let i = 0; i <= count; i++) gradient.addColorStop(i / count, colors[i % colors.length]);
    c.fillStyle = gradient;
    c.fillRect(0, 0, L, W);
  };

  const fur = (c, colors, count = 2600, length = 16) => {
    c.lineWidth = 1.4;
    for (let i = 0; i < count; i++) {
      const x = random(0, L);
      const y = random(-4, W + 4);
      const end = random(length / 2, length);
      c.strokeStyle = pick(colors);
      c.globalAlpha = random(.15, .5);
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(x - end, y + random(-4, 4));
      c.stroke();
    }
    c.globalAlpha = 1;
  };

  const blob = (c, x, y, radiusX, radiusY, rough = .25, corners = 9) => {
    const points = Array.from({ length: corners }, (_, i) => {
      const angle = i / corners * Math.PI * 2;
      const scale = random(1 - rough, 1 + rough);
      return [x + Math.cos(angle) * radiusX * scale, y + Math.sin(angle) * radiusY * scale];
    });
    const path = new Path2D();
    points.forEach((point, i) => {
      const next = points[(i + 1) % corners];
      const middle = [(point[0] + next[0]) / 2, (point[1] + next[1]) / 2];
      if (i === 0) {
        const last = points[corners - 1];
        path.moveTo((last[0] + point[0]) / 2, (last[1] + point[1]) / 2);
      }
      path.quadraticCurveTo(...point, ...middle);
    });
    path.closePath();
    return path;
  };

  const claws = (c, color, step, thickness, reach) => {
    c.fillStyle = color;
    for (let x = 0, side = 0; x < L - step / 2; x += step, side = 1 - side) {
      const root = x + random(-4, 4);
      const width = thickness * random(.75, 1.25);
      const depth = W * reach * random(.8, 1.15);
      const lean = random(8, 26);
      const y = d => side ? W + 2 - d : d - 2;
      const path = new Path2D();
      path.moveTo(root - width / 2, y(0));
      path.bezierCurveTo(root - width / 2, y(depth * .4), root + lean * .3, y(depth * .7), root + lean, y(depth));
      path.bezierCurveTo(root + lean * .6 + width * .3, y(depth * .6), root + width * .7, y(depth * .4), root + width / 2, y(0));
      looped(c, () => c.fill(path));
    }
  };

  const bands = (c, entries, bow = 0, blur = 0) => {
    const cycle = entries.reduce((sum, [, size]) => sum + size, 0);
    if (blur) {
      c.shadowBlur = blur;
    }
    for (let start = -cycle; start < L + cycle; start += cycle) {
      let x = start;
      for (const [color, size] of entries) {
        c.fillStyle = c.shadowColor = color;
        c.beginPath();
        c.moveTo(x, -10);
        c.quadraticCurveTo(x + bow, W / 2, x, W + 10);
        c.lineTo(x + size + 1, W + 10);
        c.quadraticCurveTo(x + size + 1 + bow, W / 2, x + size + 1, -10);
        c.fill();
        x += size;
      }
    }
    c.shadowBlur = 0;
  };

  const diagonal = (c, color, step, size, slant) => {
    c.fillStyle = color;
    for (let x = -step * 2; x < L + step * 2; x += step) {
      c.beginPath();
      c.moveTo(x, W);
      c.lineTo(x + slant, 0);
      c.lineTo(x + slant + size, 0);
      c.lineTo(x + size, W);
      c.fill();
    }
  };

  const chevrons = (c, color, step, size, depth) => {
    c.fillStyle = color;
    for (let x = -step; x < L + step; x += step) {
      c.beginPath();
      c.moveTo(x, 0);
      c.lineTo(x + depth, W / 2);
      c.lineTo(x, W);
      c.lineTo(x + size, W);
      c.lineTo(x + size + depth, W / 2);
      c.lineTo(x + size, 0);
      c.fill();
    }
  };

  const cloth = (c, strength = .22) => {
    for (let x = 0; x < L; x += 80) {
      const gradient = c.createLinearGradient(x, 0, x + 80, 24);
      gradient.addColorStop(0, "rgba(0,0,0,0)");
      gradient.addColorStop(.3, `rgba(255,255,255,${strength})`);
      gradient.addColorStop(.7, `rgba(0,0,0,${strength})`);
      gradient.addColorStop(1, "rgba(0,0,0,0)");
      c.fillStyle = gradient;
      c.fillRect(x, 0, 80, W);
    }
  };

  const scales = (c, dark, light, size = 20) => {
    c.lineWidth = 2;
    for (let row = 0; row * size / 2 <= W + size; row++) {
      for (let x = row % 2 * size / 2; x <= L + size; x += size) {
        const y = row * size / 2;
        c.strokeStyle = dark;
        c.beginPath();
        c.arc(x, y, size / 2, Math.PI / 2, Math.PI * 1.5);
        c.stroke();
        c.strokeStyle = light;
        c.beginPath();
        c.arc(x + 2.5, y, size / 2, Math.PI * .7, Math.PI * 1.3);
        c.stroke();
      }
    }
  };

  const cells = (stepX, rows, jitter) => {
    const columns = Math.round(L / stepX);
    const points = [];
    for (let i = 0; i < columns; i++) {
      for (let row = 0; row < rows; row++) {
        points.push([
          (i + (row % 2) / 2 + random(-jitter, jitter)) * L / columns,
          (row + .5 + random(-jitter, jitter)) * W / rows,
        ]);
      }
    }
    return points;
  };

  const cellMap = (c, points, shade) => {
    const image = c.createImageData(L, W);
    const all = points.flatMap(([x, y], i) => [[x - L, y, i], [x, y, i], [x + L, y, i]]);
    for (let x = 0; x < L; x++) {
      const near = all.filter(([px]) => Math.abs(px - x) < 130);
      for (let y = 0; y < W; y++) {
        let first = Infinity;
        let second = Infinity;
        let index = 0;
        for (const [px, py, i] of near) {
          const distance = Math.hypot(px - x, py - y);
          if (distance < first) {
            second = first;
            first = distance;
            index = i;
          } else if (distance < second) second = distance;
        }
        const [r, g, b] = shade(second - first, index, first);
        image.data.set([r, g, b, 255], (y * L + x) * 4);
      }
    }
    c.putImageData(image, 0, 0);
  };

  const mix = (a, b, t) => a.map((value, i) => value + (b[i] - value) * Math.max(0, Math.min(1, t)));

  const glow = (c, colors, count, size) => {
    for (let i = 0; i < count; i++) {
      const x = random(0, L);
      const y = random(0, W);
      const radius = random(size / 2, size);
      const color = pick(colors);
      looped(c, () => {
        const gradient = c.createRadialGradient(x, y, 0, x, y, radius);
        gradient.addColorStop(0, `${color}cc`);
        gradient.addColorStop(1, `${color}00`);
        c.fillStyle = gradient;
        c.fillRect(x - radius, y - radius, radius * 2, radius * 2);
      });
    }
  };

  const tube = c => {
    const gradient = c.createLinearGradient(0, 0, 0, W);
    gradient.addColorStop(0, "rgba(255,255,255,.3)");
    gradient.addColorStop(.07, "rgba(255,255,255,.12)");
    gradient.addColorStop(.28, "rgba(255,255,255,.3)");
    gradient.addColorStop(.5, "rgba(255,255,255,0)");
    gradient.addColorStop(.93, "rgba(0,0,0,.3)");
    gradient.addColorStop(1, "rgba(255,255,255,.2)");
    c.fillStyle = gradient;
    c.fillRect(0, 0, L, W);
  };

  const paint = draw => {
    const canvas = document.createElement("canvas");
    canvas.width = L;
    canvas.height = W;
    const c = canvas.getContext("2d");
    seed = 4242;
    draw(c);
    tube(c);
    return canvas;
  };

  const skins = [
    { name: "Polska", colors: ["#ffffff", "#e8112d"], draw(c) {
      fill(c, ["#ffffff"]);
      c.fillStyle = "#e8112d";
      c.fillRect(0, W / 2, L, W / 2);
      cloth(c);
    } },
    { name: "Lech Poznań", colors: ["#1450d2", "#ffffff"], draw(c) {
      fill(c, ["#0b4bd0"]);
      bands(c, [["#0b4bd0", 100], ["#ffffff", 60]]);
      cloth(c, .16);
    } },
    { name: "Tygrys", emoji: "🐯", colors: ["#ff8a1f", INK], draw(c) {
      fill(c, ["#ffc27a", "#ff7d14", "#ff7d14", "#ffc27a"]);
      fur(c, ["#ffd9a0", "#d95a00", "#ffa040"]);
      claws(c, INK, 53.33, 27, .72);
      fur(c, ["#ff9a3c", "#000000"], 500, 10);
    } },
    { name: "Zebra", emoji: "🦓", colors: ["#ffffff", INK], draw(c) {
      fill(c, ["#ffffff", "#f1ece4"]);
      claws(c, INK, 45.71, 28, .9);
      fur(c, ["#ffffff", "#8c8c8c"], 700, 9);
    } },
    { name: "Pszczoła", emoji: "🐝", colors: ["#ffc81a", INK], draw(c) {
      bands(c, [["#ffc81a", 86], [INK, 74]], 22, 14);
      fur(c, ["#ffe98a", "#7a5200", "#ffb300"], 3000, 14);
    } },
    { name: "Wąż koralowy", emoji: "🐍", colors: ["#e0162b", "#ffe14a"], draw(c) {
      bands(c, [["#e0162b", 130], ["#ffe14a", 32], [INK, 62], ["#ffe14a", 32]], 14);
      scales(c, "rgba(0,0,0,.38)", "rgba(255,255,255,.3)");
    } },
    { name: "Żyrafa", emoji: "🦒", colors: ["#b4641c", "#ffe7b8"], draw(c) {
      cellMap(c, cells(64, 2, .2), (edge, index) =>
        mix([255, 231, 184], index % 3 ? [176, 96, 26] : [148, 74, 16], (edge - 6) / 3));
      fur(c, ["#ffe7b8", "#6d3208"], 900, 8);
    } },
    { name: "Lampart", emoji: "🐆", colors: ["#f2ae3d", INK], draw(c) {
      fill(c, ["#ffe0a0", "#f0a834", "#f0a834", "#ffe0a0"]);
      fur(c, ["#fff0c8", "#c47a14"], 2200, 12);
      for (const [x, y] of cells(58, 2, .14)) {
        const center = blob(c, x, y, 16, 11);
        const start = random(0, 6);
        looped(c, () => {
          c.fillStyle = "#b8691a";
          c.fill(center);
          c.strokeStyle = INK;
          c.lineWidth = 7.5;
          c.setLineDash([random(18, 26), random(6, 9)]);
          c.lineDashOffset = start * 5;
          c.stroke(center);
          c.setLineDash([]);
        });
      }
    } },
    { name: "Krowa", emoji: "🐄", colors: ["#ffffff", INK], draw(c) {
      fill(c, ["#ffffff", "#f3efe8"]);
      c.fillStyle = INK;
      for (let x = 40, i = 0; x < L - 40; x += random(74, 104), i++) {
        const patch = blob(c, x, i % 2 ? W * .82 : W * .16, random(30, 44), random(26, 38), .3);
        looped(c, () => c.fill(patch));
      }
      fur(c, ["#ffffff", "#777777"], 500, 8);
    } },
    { name: "Biedronka", emoji: "🐞", colors: ["#e8161b", INK], draw(c) {
      fill(c, ["#ff5a4a", "#e8161b", "#b50d14"]);
      c.fillStyle = INK;
      c.fillRect(0, W / 2 - 2.5, L, 5);
      for (let x = 32, i = 0; x < L; x += 64, i++) {
        c.beginPath();
        c.arc(x, i % 2 ? 60 : 20, 15, 0, Math.PI * 2);
        c.fill();
      }
      c.fillStyle = "rgba(255,255,255,.45)";
      for (let x = 60; x < L; x += 128) c.fillRect(x, 8, 56, 5);
    } },
    { name: "Pyton", emoji: "🐍", colors: ["#7d8f2c", "#f3e2a0"], draw(c) {
      fill(c, ["#c9b45e", "#7d8f2c", "#5e7020", "#c9b45e"]);
      for (let x = 40; x < L; x += 80) {
        const diamond = size => new Path2D(`M${x - 44 * size} 40L${x} ${40 - 40 * size}L${x + 44 * size} 40L${x} ${40 + 40 * size}z`);
        looped(c, () => {
          c.fillStyle = "#f3e2a0";
          c.fill(diamond(.95));
          c.fillStyle = "#33290f";
          c.fill(diamond(.76));
          c.fillStyle = "#9a6a24";
          c.fill(diamond(.42));
        });
      }
      scales(c, "rgba(0,0,0,.3)", "rgba(255,255,255,.22)", 16);
    } },
    { name: "Błazenek", emoji: "🐠", colors: ["#ff6a13", "#ffffff"], draw(c) {
      fill(c, ["#ff9a3d", "#ff6a13", "#f04e00"]);
      bands(c, [["rgba(0,0,0,0)", 102], [INK, 7], ["#ffffff", 44], [INK, 7]], 30);
    } },
    { name: "Żaba trująca", emoji: "🐸", colors: ["#0a8dff", INK], draw(c) {
      cellMap(c, cells(40, 2, .34), (edge, index, distance) =>
        mix(mix([64, 224, 255], [0, 104, 246], distance / 26), [28, 28, 40], index % 5 < 2 ? (edge - 3) / 4 : 0));
    } },
    { name: "Flaming", emoji: "🦩", colors: ["#ff6fae", "#ffd3e4"], draw(c) {
      fill(c, ["#ff5c9e"]);
      for (let x = L + 40; x > -40; x -= 40) {
        for (let row = 0; row < 4; row++) {
          const px = x + (row % 2) * 20;
          const y = 10 + row * 20;
          const gradient = c.createLinearGradient(px - 34, 0, px + 10, 0);
          gradient.addColorStop(0, "#ffe3ee");
          gradient.addColorStop(.4, "#ff8fbe");
          gradient.addColorStop(1, "#f2457f");
          c.fillStyle = gradient;
          c.beginPath();
          c.ellipse(px, y, 34, 15, 0, 0, Math.PI * 2);
          c.fill();
        }
      }
    } },
    { name: "Tęcza", colors: ["#ff3b3b", "#ffe11f"], draw(c) {
      flow(c, ["#ff2d3d", "#ff8a1f", "#ffe11f", "#2fd14f", "#1f9bff", "#8a3dff"], 2);
    } },
    { name: "Arbuz", colors: ["#ff3f56", "#1d9a44"], draw(c) {
      fill(c, ["#ff5468", "#ff3048"]);
      c.fillStyle = "#e9ffd2";
      c.fillRect(0, 50, L, 30);
      c.fillStyle = "#4cc355";
      c.fillRect(0, 56, L, 24);
      c.fillStyle = "#12702f";
      for (let x = 0; x < L; x += 40) {
        const stripe = blob(c, x + 20, 70, 11, 15, .3);
        looped(c, () => c.fill(stripe));
      }
      c.fillStyle = "#2a1410";
      for (let x = 24, i = 0; x < L; x += 40, i++) {
        c.beginPath();
        c.ellipse(x, i % 2 ? 34 : 17, 7.5, 4, .25, 0, Math.PI * 2);
        c.fill();
      }
    } },
    { name: "Lawa", colors: ["#ff6a00", "#ffe45c"], draw(c) {
      cellMap(c, cells(66, 2, .3), (edge, index, distance) => edge < 5
        ? mix([255, 240, 130], [255, 140, 0], edge / 5)
        : mix(mix([255, 110, 0], [150, 24, 4], (edge - 5) / 9), [74, 20, 14], (edge - 12) / 16));
    } },
    { name: "Neon", colors: ["#ff00d4", "#00ffe0"], draw(c) {
      fill(c, ["#24103d"]);
      for (const [y, colors] of [[14, ["#ff00d4", "#a020ff"]], [66, ["#00ffe0", "#1f8bff"]]]) {
        for (const [width, alpha] of [[30, .25], [20, .4], [11, 1]]) {
          const gradient = c.createLinearGradient(0, 0, L, 0);
          for (let i = 0; i <= 8; i++) gradient.addColorStop(i / 8, colors[i % 2]);
          c.globalAlpha = alpha;
          c.fillStyle = gradient;
          c.fillRect(0, y - width / 2, L, width);
        }
        c.fillStyle = "#ffffff";
        c.fillRect(0, y - 2, L, 4);
      }
    } },
    { name: "Galaktyka", colors: ["#8a3dff", "#ff8fe6"], draw(c) {
      flow(c, ["#3a1fb8", "#8a24d6", "#d63bc0", "#5a2be0"], 2);
      glow(c, ["#ff7de0", "#38c6ff", "#5a14c8", "#ffb0f0"], 60, 70);
      c.fillStyle = "#ffffff";
      for (let i = 0; i < 170; i++) {
        c.globalAlpha = random(.5, 1);
        c.beginPath();
        c.arc(random(4, L - 4), random(4, W - 4), random(1, 3.2), 0, Math.PI * 2);
        c.fill();
      }
      c.globalAlpha = 1;
    } },
    { name: "Złoto", colors: ["#e8ae1c", "#fff3b0"], draw(c) {
      fill(c, ["#fff0a8", "#e8ae1c", "#a86c00", "#f2c84a"]);
      diagonal(c, "rgba(255,255,255,.55)", 160, 26, 40);
      diagonal(c, "rgba(255,255,255,.3)", 160, 60, 40);
      diagonal(c, "rgba(120,70,0,.25)", 160, 40, -40);
    } },
    { name: "Wieczysta Kraków", colors: ["#ffdd00", INK], draw(c) {
      fill(c, ["#ffdd00"]);
      chevrons(c, INK, 80, 38, 34);
      cloth(c, .12);
    } },
    { name: "Pogoń Grodzisk Maz.", colors: ["#e3142d", "#ffffff"], draw(c) {
      fill(c, ["#e3142d"]);
      diagonal(c, "#ffffff", 80, 34, 44);
      cloth(c, .14);
    } },
  ].map(({ draw, ...skin }) => ({ ...skin, texture: paint(draw) }));

  const plain = new Map();
  skins.plain = (color, striped) => {
    const key = color + striped;
    if (!plain.has(key)) {
      plain.set(key, paint(c => {
        fill(c, [color]);
        if (!striped) return;
        c.fillStyle = "#ffffff";
        for (const y of [8, 33, 58]) c.fillRect(0, y, L, 14);
      }));
    }
    return plain.get(key);
  };

  const EDGE = 20;
  const edged = new Map();
  skins.withEdges = (skin, color) => {
    const key = skin.name + color;
    if (!edged.has(key)) {
      edged.set(key, paint(c => {
        c.drawImage(skin.texture, 0, EDGE, L, W - EDGE * 2);
        c.fillStyle = color;
        c.fillRect(0, 0, L, EDGE);
        c.fillRect(0, W - EDGE, L, EDGE);
      }));
    }
    return edged.get(key);
  };
  return skins;
})();
