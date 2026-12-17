import * as THREE from 'three';
import { type Engine, type EngineContext } from '../engine.js';
/**
 * The open magazine: sheets rotate over the spine, bending as they go. Horizontal drag
 * drives the turn; where the hand is around the spine tilts the fold.
 */
export declare class SpreadEngine implements Engine {
    readonly group: THREE.Group<THREE.Object3DEventMap>;
    readonly maxPosition: number;
    private readonly settings;
    private readonly halfHeight;
    private readonly input;
    private readonly metrics;
    private readonly requestFrame;
    private readonly geometry;
    private readonly releaseGeometry;
    private readonly sheets;
    private readonly abort;
    private readonly shading;
    private current;
    private flights;
    private drag;
    private press;
    private hold;
    private hover;
    private hovered;
    private leader;
    private dirty;
    private last;
    private readonly ray;
    private readonly hit;
    constructor(ctx: EngineContext);
    get position(): number;
    get turning(): boolean;
    pagesInView(): {
        from: number;
        to: number;
    };
    get activeSide(): "both" | "left" | "right";
    setPageTexture(page: number, texture: THREE.Texture): void;
    cancelInput(): void;
    setShadows(on: boolean): void;
    dispose(): void;
    private randomWobble;
    private seconds;
    private wake;
    private pointAt;
    private arcLimit;
    private restingArc;
    private inFlight;
    private sheetAt;
    private curveFor;
    private setCurve;
    private commit;
    private fly;
    flip(forward: boolean): boolean;
    jumpTo(position: number): void;
    private bindInput;
    private moved;
    private cancelHold;
    private holdTick;
    private release;
    update(now: number): boolean;
    private applyUniforms;
}
