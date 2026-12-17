import * as THREE from 'three';
/** The grain as a canvas: drawn the first time, the same one from then on. */
export declare function paperPatternCanvas(): HTMLCanvasElement;
/**
 * A texture of the grain for `renderer`. The magazines it draws share one, through
 * `sharedResources`, freed with the last of them.
 */
export declare function createPaperPattern(renderer: THREE.WebGLRenderer): THREE.CanvasTexture;
