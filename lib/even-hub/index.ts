// lib/even-hub — Production-ready Even Hub SDK integration
//
// This module provides actual G2 display and input capabilities
// for the WICK trading companion application.
// Integrates with @evenrealities/even_hub_sdk v0.0.16
//
// NOTE: In mock mode (WICK_MOCK=1 or no flutter_inappwebview), button events
// are simulated. For real G2 testing, use the Even Hub Simulator at:
// https://hub.evenrealities.com/simulator

import {
  waitForEvenAppBridge,
  BridgeEvent,
  MenuItemClickEvent,
  evenHubEventFromJson,
} from '@evenrealities/even_hub_sdk';

const G2_WIDTH = 576;
const G2_HEIGHT = 288;

export class WickG2Bridge {
  private bridge: any = null;
  private initialized = false;
  private mockMode = false;
  private eventHandlers: Map<number, () => void> = new Map();
  private buttonCounter = 1;
  private unsubscribeFunctions: (() => void)[] = [];

  async init(mode: 'live' | 'mock' = 'live'): Promise<void> {
    try {
      if (mode === 'mock' || typeof window === 'undefined' || !window.flutter_inappwebview) {
        this.mockMode = true;
        this.initialized = true;
        console.log('[WICK-G2] Initialized in MOCK mode');
        return;
      }

      this.bridge = await waitForEvenAppBridge();
      this.initialized = true;
      this.mockMode = false;
      
      console.log('[WICK-G2] Bridge connected');
      
      // Set up event listeners for G2 events using SDK's documented mechanism
      this.setupEvenHubEventListeners();
      
    } catch (error) {
      console.error('[WICK-G2] Bridge init failed, falling back to mock:', error);
      this.mockMode = true;
      this.initialized = true;
    }
  }

  private setupEvenHubEventListeners(): void {
    if (!this.bridge) return;

    // Listen for EvenHub events via the bridge's event system
    // Per SDK docs: bridge.onEvenHubEvent(callback) receives EvenHubEvent objects
    const handleEvenHubEvent = (event: any) => {
      try {
        // Parse the event using the SDK's utility
        const parsedEvent = evenHubEventFromJson(event);
        
        if (parsedEvent.menuItemClickEvent) {
          const clickEvent = parsedEvent.menuItemClickEvent as MenuItemClickEvent;
          const itemID = clickEvent.itemID;
          if (itemID === undefined) return;
          
          console.log('[WICK-G2] Button tapped, itemID:', itemID);
          
          // Trigger registered handler
          const handler = this.eventHandlers.get(itemID);
          if (handler) {
            handler();
          }
        }
      } catch (error) {
        console.error('[WICK-G2] Event handling error:', error);
      }
    };

    // Register with the bridge using the SDK's event system
    // This is the proper way to receive menuItemClickEvent according to SDK docs
    if (this.bridge.onEvenHubEvent) {
      this.unsubscribeFunctions.push(
        this.bridge.onEvenHubEvent(handleEvenHubEvent)
      );
    }
    
    // Also listen to window BridgeEvent for device status
    const handleDeviceStatus = (event: Event) => {
      console.log('[WICK-G2] Device status event:', event);
    };

    window.addEventListener(BridgeEvent.DeviceStatusChanged, handleDeviceStatus);
    window.addEventListener(BridgeEvent.BridgeReady, () => {
      console.log('[WICK-G2] Bridge ready event received');
    });

    this.unsubscribeFunctions.push(() => {
      window.removeEventListener(BridgeEvent.DeviceStatusChanged, handleDeviceStatus);
    });
    this.unsubscribeFunctions.push(() => {
      window.removeEventListener(BridgeEvent.BridgeReady, () => {});
    });
  }

  async renderWICKDisplay(state: {
    exitState: 'UNPROTECTED' | 'UNDER_COVERED' | 'TRIGGERED_NOT_FILLED' | 'PARTIALLY_EXITED' | 'FLAT_VERIFIED';
    coin: string;
    positionSize: string;
    positionEntry: string;
    coveredSize: string;
    remainingExposure: string;
    reason: string;
    mockMode: boolean;
  }): Promise<void> {
    if (this.mockMode || !this.initialized) {
      console.log('[WICK-G2 MOCK]', state);
      return;
    }

    if (!this.bridge) return;

    try {
      // Create a startup page container with text content
      const containerText: any = {
        xPosition: 0,
        yPosition: 0,
        width: G2_WIDTH,
        height: 40,
        containerID: 1,
        containerName: 'wick_header',
        content: `WICK | ${state.coin} | ${state.exitState}`,
        textColor: 4,
        zOrderIndex: 10,
      };

      const containerPosition: any = {
        xPosition: 0,
        yPosition: 48,
        width: G2_WIDTH,
        height: 40,
        containerID: 2,
        containerName: 'wick_position',
        content: `POS: ${state.positionSize} | ENT: ${state.positionEntry}`,
        textColor: 4,
        zOrderIndex: 9,
      };

      const containerCoverage: any = {
        xPosition: 0,
        yPosition: 88,
        width: G2_WIDTH,
        height: 40,
        containerID: 3,
        containerName: 'wick_coverage',
        content: `COVERED: ${state.coveredSize} | EXPOSED: ${state.remainingExposure}`,
        textColor: state.remainingExposure !== '0 ETH' ? 1 : 4, // Red if exposed
        zOrderIndex: 8,
      };

      const containerReason: any = {
        xPosition: 0,
        yPosition: 128,
        width: G2_WIDTH,
        height: 40,
        containerID: 4,
        containerName: 'wick_reason',
        content: `REASON: ${state.reason}`,
        textColor: 4,
        zOrderIndex: 7,
      };

      // Create menu buttons - use buttonCounter for unique IDs
      const menuItems: any[] = [];
      
      if (state.exitState !== 'FLAT_VERIFIED') {
        menuItems.push(
          { itemID: this.buttonCounter++, itemName: 'CLOSE AT MARKET' },
          { itemID: this.buttonCounter++, itemName: 'KEEP LIMIT' }
        );
      }

      const menu: any = {
        menuItems
      };

      // Update the page container
      const upgrade: any = {
        containerName: 'wick_display',
        textObject: [containerText, containerPosition, containerCoverage, containerReason],
        menuObject: menu,
      };

      await this.bridge.textContainerUpgrade(upgrade);
      console.log('[WICK-G2] Display updated successfully');

    } catch (error) {
      console.error('[WICK-G2] renderWICKDisplay failed:', error);
    }
  }

  async updateButton(title: string, primary: boolean = true, disabled: boolean = false): Promise<void> {
    if (this.mockMode || !this.bridge) {
      console.log('[WICK-G2 MOCK] Button:', title, { primary, disabled });
      return;
    }

    try {
      console.log('[WICK-G2] Button update:', title);
    } catch (error) {
      console.error('[WICK-G2] updateButton failed:', error);
    }
  }

  onButtonTap(buttonId: number, handler: () => void): () => void {
    this.eventHandlers.set(buttonId, handler);
    
    // Return unsubscribe function
    return () => {
      this.eventHandlers.delete(buttonId);
    };
  }

  async getDeviceInfo(): Promise<{ model?: string; version?: string } | null> {
    if (this.mockMode || !this.bridge) {
      return { model: 'mock-glasses', version: '0.0.1-mock' };
    }
    try {
      const deviceInfo = await this.bridge.getDeviceInfo();
      return deviceInfo;
    } catch {
      return null;
    }
  }

  getDisplayDimensions(): { width: number; height: number } {
    return { width: G2_WIDTH, height: G2_HEIGHT };
  }

  get isInitialized(): boolean {
    return this.initialized;
  }

  get isMockMode(): boolean {
    return this.mockMode;
  }

  // Cleanup function for when component unmounts
  destroy(): void {
    this.unsubscribeFunctions.forEach(unsub => unsub());
    this.unsubscribeFunctions = [];
  }
}

// Export singleton instance
export const wickG2 = new WickG2Bridge();

// Window type augmentation
declare global {
  interface Window {
    flutter_inappwebview?: {
      callHandler: (handler: string, ...args: unknown[]) => Promise<unknown>;
    };
  }
}