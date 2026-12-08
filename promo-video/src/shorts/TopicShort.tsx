import React from "react";
import { AbsoluteFill, Sequence, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { BODY, HEAD } from "./RecipeShort";
import { Beat, Topic, beatFrames, topicFrames } from "./topics";

/** 밝은 배경이면 진한 글씨, 어두운 배경이면 흰 글씨 */
const isDark = (hex: string) => {
  const n = parseInt(hex.slice(1), 16);
  return ((n >> 16) & 255) * 0.299 + ((n >> 8) & 255) * 0.587 + (n & 255) * 0.114 < 128;
};

export const TopicShort: React.FC<{ topic: Topic }> = ({ topic }) => {
  const frame = useCurrentFrame();
  const total = topicFrames(topic);
  let t = 0;
  return (
    <AbsoluteFill style={{ backgroundColor: topic.tint, fontFamily: BODY }}>
      {topic.beats.map((b, i) => {
        const from = t;
        t += beatFrames(b);
        return (
          <Sequence key={i} from={from} durationInFrames={beatFrames(b)} premountFor={15}>
            <BeatView beat={b} topic={topic} first={i === 0} />
          </Sequence>
        );
      })}
      <div
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          height: 12,
          width: `${(frame / total) * 100}%`,
          backgroundColor: topic.accent,
        }}
      />
    </AbsoluteFill>
  );
};

const BeatView: React.FC<{ beat: Beat; topic: Topic; first: boolean }> = ({ beat, topic, first }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const ink = isDark(topic.tint) ? "#FFFFFF" : "#1F1A17";
  const s = (d: number) => spring({ frame: frame - d, fps, config: { damping: 14, stiffness: 170 } });
  const lines = beat.big.split("\n");
  const longest = Math.max(...lines.map((l) => l.length));
  const size = longest <= 8 ? (first ? 128 : 116) : longest <= 11 ? 100 : 88;
  return (
    <AbsoluteFill
      style={{
        padding: "220px 150px 440px 80px",
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
        gap: 40,
        color: ink,
      }}
    >
      {beat.emoji && (
        <div style={{ fontSize: 220, lineHeight: 1, transform: `scale(${s(0)}) rotate(${interpolate(frame, [0, 90], [-5, 3])}deg)` }}>
          {beat.emoji}
        </div>
      )}
      {beat.kicker && (
        <div
          style={{
            alignSelf: "flex-start",
            padding: "12px 28px",
            borderRadius: 999,
            backgroundColor: topic.accent,
            color: isDark(topic.accent) ? "#fff" : "#1F1A17",
            fontSize: 42,
            fontWeight: 800,
            opacity: s(2),
          }}
        >
          {beat.kicker}
        </div>
      )}
      <div style={{ fontFamily: HEAD, fontSize: size, lineHeight: 1.22, wordBreak: "keep-all" }}>
        {lines.map((l, i) => (
          <div key={i} style={{ opacity: s(4 + i * 5), transform: `translateY(${(1 - s(4 + i * 5)) * 30}px)` }}>
            {l}
          </div>
        ))}
      </div>
      {beat.small && (
        <div
          style={{
            fontSize: 50,
            fontWeight: 800,
            lineHeight: 1.4,
            color: topic.accent,
            wordBreak: "keep-all",
            opacity: s(14),
          }}
        >
          {beat.small}
        </div>
      )}
    </AbsoluteFill>
  );
};
