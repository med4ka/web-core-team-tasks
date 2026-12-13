import { useEffect } from "react";
import { CloudFlight } from "./three/CloudFlight";
import { startStoryDriver } from "./scroll/story";
import { startSkydiverProp, startStatementProps } from "./scroll/propDrivers";
import { startProbability } from "./scroll/probability";
import { startPaperStage } from "./scroll/paperDriver";
import {
  Preloader,
  AltitudeHud,
  Masthead,
  ArticleIntro,
  Statement,
} from "./sections/Prologue";
import {
  Pilots,
  Finale,
  Probability,
  AfterProbability,
  AppliedAi,
  ChapterTwo,
  PromptSplit,
  AfterPromptSplit,
} from "./sections/Body";
import {
  Maya,
  MayaSticky,
  Spectrum,
  AfterMaya,
  Closing,
  Ground,
} from "./sections/Epilogue";

export function App() {
  useEffect(() => {
    // Scroll is locked until the driver marks `is-revealed` (see scroll/story.ts).
    document.documentElement.classList.add("is-locked");
    const stop = startStoryDriver();
    const stopStatement = startStatementProps();
    const stopSkydiver = startSkydiverProp();
    const stopProbability = startProbability();
    const stopPaper = startPaperStage();
    return () => {
      stop();
      stopStatement();
      stopSkydiver();
      stopProbability();
      stopPaper();
      document.documentElement.classList.remove("is-locked");
    };
  }, []);

  return (
    <>
      <Preloader />

      <div className="page-shell">
        <CloudFlight />

        <AltitudeHud />

        <main className="page-main">
          <Masthead />
          <ArticleIntro />
          <Statement />
          <Pilots />
          <Finale />
          <Probability />
          <AfterProbability />
          <AppliedAi />
          <div className="design-flight" data-design-flight="true" aria-hidden="true" />
          <ChapterTwo />
          <PromptSplit />
          <AfterPromptSplit />
          <Maya />
          <MayaSticky />
          <Spectrum />
          <AfterMaya />
          <Closing />
        </main>

        <Ground />
      </div>
    </>
  );
}