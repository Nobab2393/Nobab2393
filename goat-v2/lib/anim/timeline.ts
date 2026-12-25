import { buildTimeline } from "./engine";
import { hookScene, buildScene, testScene } from "./scenes/market";
import { viralScene } from "./scenes/viral";
import { studioA, studioB, shockScene, albumScene } from "./scenes/reveal";
import { fallScene } from "./scenes/fall";
import { endingScene, endCard } from "./scenes/ending";

export const FULL_SCENES = [hookScene, buildScene, viralScene, studioA, studioB, shockScene, albumScene, fallScene, endingScene, endCard];
export const makeFullTimeline = () => buildTimeline(FULL_SCENES);
export const makeTestTimeline = () => buildTimeline([testScene]);
