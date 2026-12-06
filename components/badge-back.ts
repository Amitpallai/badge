/**
 * The back of the badge: a social-profile card (cream cover, black body, avatar straddling the
 * two, name + handle + bio + stats + link) drawn onto the right half of the card texture, plus a
 * few clickable regions (vote button, GitHub, website, link row) that band.tsx hit-tests with the
 * raycast UV.
 *
 * Everything below the backdrop is laid out in the units of the original 407 × 558 design and
 * scaled onto the card, so the numbers can be compared 1:1 with the reference.
 */

// card.glb's UVs give each side 1024 × 1430 px (the card's own 0.716 ratio).
export const SIDE_W = 1024;
export const SIDE_H = 1430;

type Img = HTMLImageElement | null;

export type BackProfile = {
  /** Cover line; the two dots go between the halves. */
  tagline: [string, string];
  name: string;
  handle: string;
  bio: string[];
  /** Static stat shown next to the live vote count. */
  stat: { value: string; label: string };
  link: { label: string; href: string };
  github: string;
};

export type HitId = "vote" | "github" | "site" | "link";

export type BackState = {
  /** null until the first count has loaded */
  votes: number | null;
  voted: boolean;
  sending: boolean;
  error: boolean;
  /** region under the pointer, and region being pressed */
  hot: HitId | null;
  pressed: HitId | null;
};

export const IDLE: BackState = {
  votes: null,
  voted: false,
  sending: false,
  error: false,
  hot: null,
  pressed: null,
};

// --- placement on the card -------------------------------------------------------------------
const DESIGN_W = 407;
const DESIGN_H = 558;
const CARD_W = 1024; // on the 1024-wide side
const S = CARD_W / DESIGN_W;
const CARD_X = (SIDE_W - CARD_W);
const CARD_Y = 0.011 * SIDE_H; // the clip's hook covers the top 12 %: stay below it

const CREAM = "#f1f0ec";
const GREY = "#8a8a8e";
const BLUE = "#1d9bf0";
const LINK_BLUE = "#2f9bef";
const SPLIT = 278; // where the cream cover turns black

// clickable regions, in design units (padded a little past what's drawn)
const REGIONS: { id: HitId; x: number; y: number; w: number; h: number }[] = [
  { id: "vote", x: 228, y: 214, w: 163, h: 50 },
  { id: "github", x: 152, y: 219, w: 38, h: 40 },
  { id: "site", x: 190, y: 219, w: 36, h: 40 },
  { id: "link", x: 18, y: 506, w: 300, h: 36 },
];
const VOTE = { x: 234, y: 222, w: 151, h: 34 };

/** Which clickable region (if any) is at x, y of the back side, in its 1024 × 1430 pixels. */
export function hitTest(x: number, y: number): HitId | null {
  const dx = (x - CARD_X) / S;
  const dy = (y - CARD_Y) / S;
  for (const r of REGIONS)
    if (dx >= r.x && dx <= r.x + r.w && dy >= r.y && dy <= r.y + r.h) return r.id;
  return null;
}

// --- drawing helpers --------------------------------------------------------------------------


function coverImage(ctx: CanvasRenderingContext2D, img: Img, x: number, y: number, w: number, h: number) {
  if (!img) return;
  const s = Math.max(w / img.width, h / img.height);
  const [sw, sh] = [w / s, h / s];
  ctx.drawImage(img, (img.width - sw) / 2, (img.height - sh) / 2, sw, sh, x, y, w, h);
}

// (made on first use: Path2D doesn't exist while Next renders the page on the server)
const GITHUB_PATH =
  "M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0024 12.297c0-6.627-5.373-12-12-12";
let github: Path2D | undefined;

function heart(ctx: CanvasRenderingContext2D, cx: number, cy: number, size: number) {
  const s = size / 2;
  ctx.beginPath();
  ctx.moveTo(cx, cy + s * 0.95);
  ctx.bezierCurveTo(cx - s * 1.7, cy - s * 0.1, cx - s * 0.95, cy - s * 1.25, cx, cy - s * 0.5);
  ctx.bezierCurveTo(cx + s * 0.95, cy - s * 1.25, cx + s * 1.7, cy - s * 0.1, cx, cy + s * 0.95);
  ctx.fill();
}

function check(ctx: CanvasRenderingContext2D, cx: number, cy: number, size: number, width: number) {
  ctx.beginPath();
  ctx.moveTo(cx - size * 0.5, cy + size * 0.02);
  ctx.lineTo(cx - size * 0.12, cy + size * 0.4);
  ctx.lineTo(cx + size * 0.55, cy - size * 0.38);
  Object.assign(ctx, { lineWidth: width, lineCap: "round", lineJoin: "round" });
  ctx.stroke();
}

/** Round "verified" rosette with a tick, like the reference's blue badge. */
function verified(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number) {
  ctx.fillStyle = BLUE;
  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.78, 0, 2 * Math.PI);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * 2 * Math.PI;
    ctx.moveTo(cx + Math.cos(a) * r * 0.62 + r * 0.4, cy + Math.sin(a) * r * 0.62);
    ctx.arc(cx + Math.cos(a) * r * 0.62, cy + Math.sin(a) * r * 0.62, r * 0.4, 0, 2 * Math.PI);
  }
  ctx.fill();
  ctx.strokeStyle = "#fff";
  check(ctx, cx, cy, r * 0.95, r * 0.2);
}

function globe(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number) {
  ctx.strokeStyle = "#000";
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, 2 * Math.PI);
  ctx.moveTo(cx + r * 0.42, cy);
  ctx.ellipse(cx, cy, r * 0.42, r, 0, 0, 2 * Math.PI);
  ctx.moveTo(cx - r, cy);
  ctx.lineTo(cx + r, cy);
  ctx.moveTo(cx + r * 0.86, cy - r * 0.5);
  ctx.lineTo(cx - r * 0.86, cy - r * 0.5);
  ctx.moveTo(cx + r * 0.86, cy + r * 0.5);
  ctx.lineTo(cx - r * 0.86, cy + r * 0.5);
  ctx.stroke();
}

function chain(ctx: CanvasRenderingContext2D, cx: number, cy: number) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(-Math.PI / 4);
  ctx.strokeStyle = GREY;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.roundRect(-6.5, -2.6, 8.5, 5.2, 2.6);
  ctx.roundRect(-2, -2.6, 8.5, 5.2, 2.6);
  ctx.stroke();
  ctx.restore();
}

function text(
  ctx: CanvasRenderingContext2D,
  str: string,
  x: number,
  y: number,
  font: string,
  color: string,
  align: CanvasTextAlign = "left",
) {
  Object.assign(ctx, { font, fillStyle: color, textAlign: align, textBaseline: "middle" });
  ctx.fillText(str, x, y);
  return ctx.measureText(str).width;
}

// --- the card ---------------------------------------------------------------------------------
export function drawBack(
  ctx: CanvasRenderingContext2D,
  { avatar, font }: { avatar: Img; font: string },
  p: BackProfile,
  st: BackState,
) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(SIDE_W, 0, SIDE_W, SIDE_H);
  ctx.clip();
  ctx.translate(SIDE_W, 0); // from here the back side is 0 … 1024 × 0 … 1430

  ctx.translate(CARD_X, CARD_Y);
  ctx.scale(S, S); // from here: the 407 × 558 design

 
  ctx.beginPath();
  ctx.roundRect(0, 0, DESIGN_W, DESIGN_H, 29);
  ctx.fill();
  ctx.shadowColor = "transparent";
  ctx.clip();
  ctx.fillStyle = CREAM;
  ctx.fillRect(0, 0, DESIGN_W, SPLIT);
  ctx.fillStyle = "#000";
  ctx.fillRect(0, SPLIT, DESIGN_W, DESIGN_H - SPLIT);

  // cover line: TEXT ●● TEXT
  {
    const f = `500 15px ${font}`;
    ctx.font = f;
    const [a, b] = p.tagline.map((t) => ctx.measureText(t).width);
    const r = 6.3;
    const gap = 9;
    const dotsW = 4 * r - 2;
    const x0 = DESIGN_W / 2 - (a + gap + dotsW + gap + b) / 2;
    text(ctx, p.tagline[0], x0, 138, f, "#0a0a0a");
    ctx.fillStyle = "#0a0a0a";
    ctx.beginPath();
    ctx.arc(x0 + a + gap + r, 138, r, 0, 2 * Math.PI);
    ctx.arc(x0 + a + gap + 3 * r - 2, 138, r, 0, 2 * Math.PI);
    ctx.fill();
    text(ctx, p.tagline[1], x0 + a + gap + dotsW + gap, 138, f, "#0a0a0a");
  }

  // avatar, straddling the cover and the body
  ctx.fillStyle = "#000";
  ctx.beginPath();
  ctx.roundRect(23, 218, 115, 115, 15);
  ctx.fill();
  if (avatar) {
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(28, 223, 105, 105, 10);
    ctx.clip();
    coverImage(ctx, avatar, 28, 223, 105, 105);
    ctx.restore();
  }

  // social icons
  const icon = (id: HitId, cx: number) => {
    if (st.hot === id) {
      ctx.fillStyle = "rgba(0, 0, 0, 0.09)";
      ctx.beginPath();
      ctx.arc(cx, 239, 15.5, 0, 2 * Math.PI);
      ctx.fill();
    }
  };
  icon("github", 171);
  icon("site", 208);
  ctx.save();
  ctx.translate(171 - 9, 239 - 9);
  ctx.scale(18 / 24, 18 / 24);
  ctx.fillStyle = "#000";
  ctx.fill((github ??= new Path2D(GITHUB_PATH)));
  ctx.restore();
  globe(ctx, 208, 239, 8.4);

  // vote button
  {
    const { x, y, w, h } = VOTE;
    const [cx, cy] = [x + w / 2, y + h / 2];
    const down = st.pressed === "vote";
    ctx.save();
    ctx.translate(cx, cy);
    if (down) ctx.scale(0.95, 0.95);
    ctx.translate(-cx, -cy);
    ctx.fillStyle = st.voted ? BLUE : down ? "#3a3a3a" : st.hot === "vote" ? "#2a2a2a" : "#000";
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, h / 2);
    ctx.fill();
    if (!st.voted) {
      ctx.strokeStyle = "rgba(255, 255, 255, 0.28)";
      ctx.lineWidth = 0.8;
      ctx.stroke();
    }
    const label = st.voted ? "Voted" : st.error ? "Try again" : st.sending ? "Sending…" : "Vote for Amit";
    const f = `600 14.5px ${font}`;
    ctx.font = f;
    const lw = ctx.measureText(label).width;
    const iconW = 13;
    const gap = 6;
    const left = cx - (iconW + gap + lw) / 2;
    ctx.fillStyle = "#fff";
    ctx.strokeStyle = "#fff";
    if (st.voted) check(ctx, left + iconW / 2, cy, 10, 2.1);
    else {
      ctx.fillStyle = st.error ? "#ff8a80" : "#ff5d73";
      heart(ctx, left + iconW / 2, cy, iconW);
    }
    text(ctx, label, left + iconW + gap, cy + 0.5, f, "#fff");
    ctx.restore();
  }

  // identity
  const nameFont = `700 26px ${font}`;
  const nameW = text(ctx, p.name, 28, 366, nameFont, "#fff");
  verified(ctx, 28 + nameW + 8 + 11, 366, 11);
  text(ctx, p.handle, 28, 392, `500 14.5px ${font}`, GREY);
  p.bio.forEach((line, i) => text(ctx, line, 28, 430 + i * 22, `400 15px ${font}`, "#fff"));

  // stats: live votes + one fixed
  {
    const count = st.votes === null ? "…" : st.votes.toLocaleString("en-US");
    const items = [
      { v: count, l: st.votes === 1 ? "Vote" : "Votes" },
      { v: p.stat.value, l: p.stat.label },
    ];
    let x = 28;
    for (const { v, l } of items) {
      x += text(ctx, v, x, 487, `600 15px ${font}`, "#fff") + 5;
      x += text(ctx, l, x, 487, `400 15px ${font}`, GREY) + 22;
    }
  }

  // link row
  chain(ctx, 34, 523);
  const lw = text(ctx, p.link.label, 47, 523, `500 15px ${font}`, LINK_BLUE);
  if (st.hot === "link") {
    ctx.fillStyle = LINK_BLUE;
    ctx.fillRect(47, 531, lw, 1);
  }

  ctx.restore(); // card clip
  ctx.restore(); // back side
}
