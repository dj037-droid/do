import React from "react";
import {
  AbsoluteFill,
  Img,
  continueRender,
  delayRender,
  OffthreadVideo,
  Sequence,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";

// 글꼴은 public/fonts 에 들어 있어 인터넷 없이도 렌더링됩니다 (둘 다 OFL 무료 글꼴).
export const HEAD = "Jua";
export const BODY = "Noto Sans KR";
if (typeof document !== "undefined") {
  const handle = delayRender("한글 글꼴 불러오기");
  Promise.all([
    new FontFace(HEAD, `url(${staticFile("fonts/Jua-Regular.ttf")})`).load(),
    new FontFace(BODY, `url(${staticFile("fonts/NotoSansKR.ttf")})`, { weight: "100 900" }).load(),
  ])
    .then((faces) => faces.forEach((f) => document.fonts.add(f)))
    .finally(() => continueRender(handle));
}

export type ShortRecipe = {
  id: string;
  title: string;
  emoji: string;
  minutes: number;
  hook: string;
  tint: string;
  ingredients: string[];
  sauce: string[];
  steps: string[];
  split: { afterStep: number; months: number | null; note: string } | null;
  kcal: number;
  protein: number;
  allergens: string[];
  media: (string | null)[];
};

export const FPS = 30;
const HOOK = 75; // 2.5초: 첫 장면에서 멈추게
const INGR = 105;
const STEP = 84;
const BABY = 96;
const OUTRO = 90;

const INK = "#2B1D14";
const ACCENT = "#FF6B35";

type Scene = { from: number; len: number; el: React.ReactNode };

export function scenes(r: ShortRecipe): Scene[] {
  const out: Scene[] = [];
  let t = 0;
  const add = (len: number, el: React.ReactNode) => {
    out.push({ from: t, len, el });
    t += len;
  };
  add(HOOK, <Hook r={r} />);
  add(INGR, <Ingredients r={r} />);
  r.steps.forEach((s, i) => {
    add(STEP, <Step r={r} i={i} text={s} />);
    if (r.split && r.split.afterStep === i) add(BABY, <Baby r={r} />);
  });
  add(OUTRO, <Outro r={r} />);
  return out;
}

export const durationOf = (r: ShortRecipe) =>
  scenes(r).reduce((a, s) => a + s.len, 0);

export const RecipeShort: React.FC<{ recipe: ShortRecipe }> = ({ recipe }) => {
  const frame = useCurrentFrame();
  const total = durationOf(recipe);
  return (
    <AbsoluteFill style={{ backgroundColor: recipe.tint, fontFamily: BODY, color: INK }}>
      {scenes(recipe).map((s, i) => (
        <Sequence key={i} from={s.from} durationInFrames={s.len} premountFor={15}>
          {s.el}
        </Sequence>
      ))}
      {/* 진행 막대: 끝까지 보게 만드는 장치 */}
      <div
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          height: 12,
          width: `${(frame / total) * 100}%`,
          backgroundColor: ACCENT,
        }}
      />
    </AbsoluteFill>
  );
};

/* ---------- 공통 ---------- */

const pop = (frame: number, fps: number, delay = 0) =>
  spring({ frame: frame - delay, fps, config: { damping: 14, stiffness: 160 } });

const Media: React.FC<{ src: string | null }> = ({ src }) => {
  if (!src) return null;
  const style: React.CSSProperties = { width: "100%", height: "100%", objectFit: "cover" };
  return (
    <AbsoluteFill>
      {/\.(mp4|mov)$/i.test(src) ? (
        <OffthreadVideo src={staticFile(src)} style={style} muted />
      ) : (
        <Img src={staticFile(src)} style={style} />
      )}
      <AbsoluteFill
        style={{
          background:
            "linear-gradient(180deg, rgba(0,0,0,0.55) 0%, rgba(0,0,0,0) 35%, rgba(0,0,0,0) 60%, rgba(0,0,0,0.55) 100%)",
        }}
      />
    </AbsoluteFill>
  );
};

/** 쇼츠 화면의 아래(제목·버튼)와 오른쪽(좋아요 버튼)을 피한 안전 영역 */
const Safe: React.FC<{ children: React.ReactNode; justify?: React.CSSProperties["justifyContent"] }> = ({
  children,
  justify = "center",
}) => (
  <AbsoluteFill
    style={{
      padding: "220px 150px 420px 80px",
      display: "flex",
      flexDirection: "column",
      justifyContent: justify,
      gap: 36,
    }}
  >
    {children}
  </AbsoluteFill>
);

const Label: React.FC<{ children: React.ReactNode; dark?: boolean }> = ({ children, dark }) => (
  <div
    style={{
      alignSelf: "flex-start",
      padding: "14px 30px",
      borderRadius: 999,
      backgroundColor: dark ? "rgba(255,255,255,0.92)" : INK,
      color: dark ? INK : "#fff",
      fontSize: 44,
      fontWeight: 800,
    }}
  >
    {children}
  </div>
);

/* ---------- 장면 ---------- */

const Hook: React.FC<{ r: ShortRecipe }> = ({ r }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s = pop(frame, fps);
  const photo = r.media[0];
  return (
    <AbsoluteFill>
      <Media src={photo} />
      <Safe>
        <div
          style={{
            fontFamily: HEAD,
            fontSize: 92,
            lineHeight: 1.15,
            color: photo ? "#fff" : ACCENT,
            transform: `translateY(${(1 - s) * 40}px)`,
            opacity: s,
          }}
        >
          {r.hook}
        </div>
        {!photo && (
          <div
            style={{
              fontSize: 340,
              lineHeight: 1,
              textAlign: "center",
              transform: `scale(${0.6 + 0.4 * pop(frame, fps, 6)}) rotate(${interpolate(frame, [0, 75], [-6, 4])}deg)`,
            }}
          >
            {r.emoji}
          </div>
        )}
        <div
          style={{
            fontFamily: HEAD,
            fontSize: 128,
            lineHeight: 1.1,
            color: photo ? "#fff" : INK,
            opacity: pop(frame, fps, 10),
          }}
        >
          {r.title}
        </div>
        <Label dark={!!photo}>⏱ {r.minutes}분 레시피</Label>
      </Safe>
    </AbsoluteFill>
  );
};

const Ingredients: React.FC<{ r: ShortRecipe }> = ({ r }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const items = r.ingredients.slice(0, 6);
  return (
    <Safe justify="flex-start">
      <Label>재료</Label>
      {items.map((x, i) => {
        const s = pop(frame, fps, 4 + i * 5);
        return (
          <div
            key={x}
            style={{
              fontSize: 64,
              fontWeight: 800,
              padding: "22px 34px",
              borderRadius: 28,
              backgroundColor: "#fff",
              boxShadow: "0 8px 0 rgba(43,29,20,0.08)",
              opacity: s,
              transform: `translateX(${(1 - s) * -60}px)`,
            }}
          >
            {x}
          </div>
        );
      })}
      {r.sauce.length > 0 && (
        <div style={{ fontSize: 46, fontWeight: 500, opacity: pop(frame, fps, 40) }}>
          양념: {r.sauce.join(", ")}
        </div>
      )}
    </Safe>
  );
};

const Step: React.FC<{ r: ShortRecipe; i: number; text: string }> = ({ r, i, text }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const photo = r.media[i + 1];
  const s = pop(frame, fps);
  return (
    <AbsoluteFill>
      <Media src={photo} />
      <Safe justify={photo ? "flex-end" : "center"}>
        <div
          style={{
            fontFamily: HEAD,
            fontSize: photo ? 120 : 220,
            lineHeight: 1,
            color: photo ? "#fff" : ACCENT,
            transform: `scale(${0.7 + 0.3 * s})`,
            transformOrigin: "left bottom",
          }}
        >
          {i + 1}
          <span style={{ fontSize: photo ? 56 : 80, color: photo ? "#fff" : INK }}> / {r.steps.length}</span>
        </div>
        <div
          style={{
            fontSize: text.length > 40 ? 64 : 76,
            fontWeight: 800,
            lineHeight: 1.35,
            wordBreak: "keep-all",
            color: photo ? "#fff" : INK,
            textShadow: photo ? "0 4px 18px rgba(0,0,0,0.5)" : undefined,
            opacity: interpolate(frame, [4, 14], [0, 1], { extrapolateRight: "clamp" }),
          }}
        >
          {text}
        </div>
      </Safe>
    </AbsoluteFill>
  );
};

const Baby: React.FC<{ r: ShortRecipe }> = ({ r }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s = pop(frame, fps);
  return (
    <AbsoluteFill style={{ backgroundColor: "#FFF4D6" }}>
      <Safe>
        <div style={{ fontSize: 200, transform: `scale(${s})` }}>👶</div>
        <div style={{ fontFamily: HEAD, fontSize: 104, lineHeight: 1.15, color: ACCENT }}>
          잠깐! 여기서
          <br />
          아기 몫 덜어내기
        </div>
        {r.split?.months && <Label>생후 {r.split.months}개월부터</Label>}
        <div style={{ fontSize: 50, fontWeight: 500, lineHeight: 1.45, wordBreak: "keep-all", opacity: pop(frame, fps, 12) }}>
          {r.split?.note}
        </div>
      </Safe>
    </AbsoluteFill>
  );
};

const Outro: React.FC<{ r: ShortRecipe }> = ({ r }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return (
    <Safe>
      <div style={{ fontSize: 260, textAlign: "center", transform: `scale(${pop(frame, fps)})` }}>{r.emoji}</div>
      <div style={{ fontFamily: HEAD, fontSize: 110, textAlign: "center" }}>완성!</div>
      <div style={{ display: "flex", gap: 20, justifyContent: "center", opacity: pop(frame, fps, 8) }}>
        <Label>{r.kcal}kcal</Label>
        <Label>단백질 {r.protein}g</Label>
      </div>
      <div
        style={{
          marginTop: 30,
          fontSize: 58,
          fontWeight: 800,
          textAlign: "center",
          lineHeight: 1.4,
          color: ACCENT,
          opacity: pop(frame, fps, 18),
        }}
      >
        전체 레시피는 고정 댓글 👇
        <br />
        <span style={{ color: INK }}>매일 아이 밥 고민 끝, 구독!</span>
      </div>
    </Safe>
  );
};
