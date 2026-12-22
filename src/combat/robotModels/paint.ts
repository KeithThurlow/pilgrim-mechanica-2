// The robots' paint for the modelling kit's sections (src/look/modelKit.ts): white hard shell over dark mechanics,
// with a slate machine band as the one accent (docs/art-style.md, Enemies; Keith 2026-11-01 for the white).
import type { Paint } from "../../look/modelKit";
import { ROBOT_PALETTE as P } from "../robotPalette";

export const ROBOT_PAINT: Paint = {
  plating: P.plate, secondary: P.plateDim, dark: P.dark, mechanical: P.joint,
  trim: P.band, lighting: P.beamCore, detail: 0x8d9296, visor: 0x10151a,
};
