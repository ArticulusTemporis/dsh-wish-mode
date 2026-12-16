// host/tools-entry.js — harness-facing entry for the canvas tools bridge.
//
// This is the patch-row target (cordis.patch.yml -> id
// dsh-canvas-design-harness-tools). It wires the real @deepseek-ai/dsh-tools
// defineTool into the pure bridge logic in ./tools.js. The bare import
// resolves in the harness through the profile module tree / fallback dir;
// offline tests import ./tools.js directly and pass defineTool explicitly.
// The canvasHarness service is provided by plugin.js (row 1), so it must be
// declared here or Cordis rejects the ctx.canvasHarness access in tools.js.

import { registerCanvasTools } from "./tools.js";

export const name = "dsh-canvas-design-harness-tools";
export const inject = ["tools", "canvasHarness"];

const defineTool = (definition) => definition;  // DSH 0.3: defineTool is a type helper; plain object is the contract.

export function apply(ctx) {
  registerCanvasTools(ctx, { defineTool });
}

export default { name, inject, apply };
