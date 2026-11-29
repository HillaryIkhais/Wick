// lib/even-hub — G2 renderer and input bridge
//
// WICK renders to the Even Realities G2 through SDK containers, not through the
// DOM. The glasses composite a fixed 576×288 canvas out of absolutely
// positioned containers; React markup in the page is invisible on the device.
//
// Contract (Even Hub docs, SDK 0.0.16):
//   • max 8 text containers per page, max 4 image containers
//   • exactly ONE container carries isEventCapture: 1
//   • zOrderIndex is all-or-nothing: if any container sets it, all must, and
//     no two may share a value
//   • textColor 0–4 is brightness, not colour (the display is monochrome green)
//   • rebuildPageContainer replaces the menu wholesale — omitting menuObject
//     clears the custom items
//   • menu itemID must be a non-zero uint32 and comes back on menuItemClickEvent

import {
  waitForEvenAppBridge,
  CreateStartUpPageContainer,
  RebuildPageContainer,
  TextContainerProperty,
  MenuContainerProperty,
  MenuItemProperty,
  StartUpPageCreateResult,
  OsEventTypeList,
  type EvenAppBridge,
} from "@evenrealities/even_hub_sdk";

import type { G2ViewModel } from "../display/view-model";

export const G2_WIDTH = 576;
export const G2_HEIGHT = 288;

/** Stable menu identifiers — these come back on the click event. */
export const G2_MENU = {
  CLOSE_AT_MARKET: 1,
  KEEP_LIMIT: 2,
} as const;

export type G2Action = "close_at_market" | "keep_limit";

function withTimeout<T>(promise: Promise<T>, ms: number, label: string): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(
      () => reject(new Error(`${label} timed out after ${ms}ms`)),
      ms,
    );
    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (err) => {
        clearTimeout(timer);
        reject(err);
      },
    );
  });
}

/**
 * Build the seven text containers that make up the WICK screen.
 *
 * Layout (576×288). The firmware font renders ~30px tall, so every single
 * line container is 30px high — a shorter container overflows and the
 * firmware paints an overflow marker in its corner.
 *
 *   1  capture   full-screen invisible input surface (isEventCapture)
 *   2  header    brand · market · data mode
 *   3  hero      boxed state + cause
 *   4  position  position and entry
 *   5  coverage  covered vs still exposed
 *   6  orders    exit-order lifecycle + bounded execution preview
 *   7  footer    boxed principle + approval line
 */
export function buildTextContainers(vm: G2ViewModel): TextContainerProperty[] {
  const base = { borderWidth: 0, borderColor: 0, paddingLength: 0 };
  const W = 574; // 2px right margin keeps the box border off the canvas edge

  return [
    // 1 — input surface. Documented pattern: a full-screen text container with
    // a single space collects every tap while drawing nothing.
    new TextContainerProperty({
      ...base,
      xPosition: 0,
      yPosition: 0,
      width: G2_WIDTH,
      height: G2_HEIGHT,
      containerID: 1,
      containerName: "capture",
      content: " ",
      isEventCapture: 1,
      textColor: 0,
      zOrderIndex: 1,
    }),

    // 2 — brand and data mode. The mode is always on screen: MOCK or TESTNET.
    new TextContainerProperty({
      ...base,
      xPosition: 0,
      yPosition: 4,
      width: W,
      height: 30,
      containerID: 2,
      containerName: "header",
      content: vm.header,
      textColor: 3,
      zOrderIndex: 9,
    }),

    // 3 — the state, boxed, with the cause underneath it.
    new TextContainerProperty({
      ...base,
      borderWidth: 1,
      borderColor: 8,
      paddingLength: 4,
      xPosition: 0,
      yPosition: 36,
      width: W,
      height: 70,
      containerID: 3,
      containerName: "hero",
      content: `${vm.hero}\n${vm.story}`,
      textColor: 4,
      zOrderIndex: 8,
    }),

    // 4 — what the position actually is.
    new TextContainerProperty({
      ...base,
      xPosition: 0,
      yPosition: 108,
      width: W,
      height: 30,
      containerID: 4,
      containerName: "position",
      content: vm.position,
      textColor: 4,
      zOrderIndex: 7,
    }),

    // 5 — how much of it is still uncovered.
    new TextContainerProperty({
      ...base,
      xPosition: 0,
      yPosition: 140,
      width: W,
      height: 30,
      containerID: 5,
      containerName: "coverage",
      content: vm.coverage,
      textColor: 4,
      zOrderIndex: 6,
    }),

    // 6 — exit-order lifecycle counts and the bounded execution preview.
    new TextContainerProperty({
      ...base,
      xPosition: 0,
      yPosition: 172,
      width: W,
      height: 30,
      containerID: 6,
      containerName: "orders",
      content: vm.orders,
      textColor: 3,
      zOrderIndex: 5,
    }),

    // 7 — the safety line, boxed.
    new TextContainerProperty({
      ...base,
      borderWidth: 1,
      borderColor: 6,
      paddingLength: 4,
      xPosition: 0,
      yPosition: 212,
      width: W,
      height: 72,
      containerID: 7,
      containerName: "footer",
      content: `${vm.footer}\n${vm.principle}`,
      textColor: 2,
      zOrderIndex: 4,
    }),
  ];
}

export class WickG2Bridge {
  private bridge: EvenAppBridge | null = null;
  private connected = false;
  private pageCreated = false;
  private handlers: Map<number, () => void> = new Map();
  private lastView: G2ViewModel | null = null;

  /**
   * Connect to the Even Hub bridge.
   *
   * In the simulator this resolves immediately. On hardware it resolves when
   * the Even App webview has booted. In a plain browser it never resolves, so
   * it is raced against a timeout and the DOM preview takes over.
   */
  async init(timeoutMs = 8000): Promise<boolean> {
    if (typeof window === "undefined") return false;

    try {
      this.bridge = await withTimeout(
        waitForEvenAppBridge(),
        timeoutMs,
        "waitForEvenAppBridge",
      );
      this.connected = true;

      this.bridge.onEvenHubEvent((event: unknown) => {
        this.handleEvent(event);
      });

      console.log("[WICK-G2] bridge connected");
      return true;
    } catch (err) {
      this.connected = false;
      console.warn(
        "[WICK-G2] no Even Hub bridge (browser preview):",
        err instanceof Error ? err.message : err,
      );
      return false;
    }
  }

  private handleEvent(event: unknown): void {
    const e = event as {
      menuItemClickEvent?: { itemID?: number };
      textEvent?: { eventType?: number };
    };

    const itemID = e?.menuItemClickEvent?.itemID;
    if (typeof itemID === "number") {
      console.log(`[WICK-G2] menu item ${itemID} selected`);
      const handler = this.handlers.get(itemID);
      if (handler) handler();
      return;
    }

    // Root-page double tap must show the system exit confirmation dialog.
    if (e?.textEvent?.eventType === OsEventTypeList.DOUBLE_CLICK_EVENT) {
      void this.bridge?.shutDownPageContainer(1);
    }
  }

  /** Register a handler for a contextual-menu item. */
  onAction(itemID: number, handler: () => void): () => void {
    this.handlers.set(itemID, handler);
    return () => {
      this.handlers.delete(itemID);
    };
  }

  /** Render the WICK screen on the glasses. */
  async render(vm: G2ViewModel): Promise<void> {
    this.lastView = vm;
    if (!this.bridge || !this.connected) return;

    const textObject = buildTextContainers(vm);

    // The menu is replaced wholesale on every rebuild: carry it forward while
    // there is something to protect, drop it once the position is flat.
    const menuObject = vm.actionable
      ? new MenuContainerProperty({
          menuItems: [
            new MenuItemProperty({
              itemName: "CLOSE AT MARKET",
              itemID: G2_MENU.CLOSE_AT_MARKET,
            }),
            new MenuItemProperty({
              itemName: "KEEP LIMIT",
              itemID: G2_MENU.KEEP_LIMIT,
            }),
          ],
        })
      : undefined;

    try {
      if (!this.pageCreated) {
        const result = await this.bridge.createStartUpPageContainer(
          new CreateStartUpPageContainer({
            containerTotalNum: textObject.length,
            textObject,
            ...(menuObject ? { menuObject } : {}),
          }),
        );

        if (result !== StartUpPageCreateResult.success) {
          console.error("[WICK-G2] createStartUpPageContainer failed:", result);
          return;
        }

        this.pageCreated = true;

        // Readiness marker — the simulator drops input until this exists.
        console.log(
          `[WICK-G2] READY containers=${textObject.length} menu=${
            vm.actionable ? "CLOSE_AT_MARKET,KEEP_LIMIT" : "none"
          } state=${vm.exitState}`,
        );
      } else {
        const ok = await this.bridge.rebuildPageContainer(
          new RebuildPageContainer({
            containerTotalNum: textObject.length,
            textObject,
            ...(menuObject ? { menuObject } : {}),
          }),
        );
        if (!ok) console.error("[WICK-G2] rebuildPageContainer failed");
      }
    } catch (err) {
      console.error(
        "[WICK-G2] render failed:",
        err instanceof Error ? err.message : err,
      );
    }
  }

  /** Re-render the last known view — used after a rebuild-triggering event. */
  async refresh(): Promise<void> {
    if (this.lastView) await this.render(this.lastView);
  }

  get isConnected(): boolean {
    return this.connected;
  }

  get isMockMode(): boolean {
    return !this.connected;
  }

  get hasPage(): boolean {
    return this.pageCreated;
  }
}

/**
 * The bridge owns a single glasses page. A second createStartUpPageContainer
 * is rejected by the simulator, so the instance must survive module reloads —
 * otherwise a Fast Refresh would orphan the live page. Keeping it on the
 * window object makes hot reloads safe and is a no-op in production.
 */
const globalScope = globalThis as unknown as { __wickG2?: WickG2Bridge };

export const wickG2 = globalScope.__wickG2 ?? (globalScope.__wickG2 = new WickG2Bridge());
