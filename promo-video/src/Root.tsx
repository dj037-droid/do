import { Composition } from "remotion";
import { MyComposition } from "./Composition";
import data from "./shorts/data.json";
import { TopicShort } from "./shorts/TopicShort";
import { TOPICS, TOPIC_FPS, topicFrames } from "./shorts/topics";
import { FPS, RecipeShort, ShortRecipe, durationOf } from "./shorts/RecipeShort";

const recipes = data as ShortRecipe[];

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <MyComposition />
      {/* 레시피 쇼츠: 레시피마다 하나씩 (id = short-<레시피id>) */}
      {recipes.map((r) => (
        <Composition
          key={r.id}
          id={`short-${r.id}`}
          component={RecipeShort}
          durationInFrames={durationOf(r)}
          fps={FPS}
          width={1080}
          height={1920}
          defaultProps={{ recipe: r }}
        />
      ))}
      {/* 주제형 쇼츠 (id = topic-<주제id>) */}
      {TOPICS.map((t) => (
        <Composition
          key={t.id}
          id={`topic-${t.id}`}
          component={TopicShort}
          durationInFrames={topicFrames(t)}
          fps={TOPIC_FPS}
          width={1080}
          height={1920}
          defaultProps={{ topic: t }}
        />
      ))}
    </>
  );
};
