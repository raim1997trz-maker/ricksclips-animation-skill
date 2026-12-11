import React from "react";
import { Composition, registerRoot } from "remotion";
import { Weinsberg, W_FRAMES } from "../../videos/court/Weinsberg";
const Root: React.FC = () => <Composition id="Weinsberg" component={Weinsberg} durationInFrames={W_FRAMES} fps={30} width={1080} height={1920} />;
registerRoot(Root);
