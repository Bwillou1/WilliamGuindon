import * as THREE from 'three';
import type { ResolvedSettings } from '../options.js';
import type { SharedResources } from '../shared.js';
import { type SheetMesh, type SheetShading, type SheetUniforms } from '../paper/paperMaterial.js';
export declare function createSingleGeometry(aspect: number): THREE.BufferGeometry;
/** The sheet geometry for `aspect`, shared by the magazines a renderer draws; `release` it when done. */
export declare function sharedSingleGeometry(shared: SharedResources, aspect: number): {
    geometry: THREE.BufferGeometry<THREE.NormalBufferAttributes, THREE.BufferGeometryEventMap>;
    release: () => void;
};
export interface SingleSheetUniforms extends SheetUniforms {
    uPileLift: THREE.IUniform<THREE.Vector3>;
    uPileReach: THREE.IUniform<THREE.Vector2>;
    uConeTaper: THREE.IUniform<number>;
    uTailCurl: THREE.IUniform<THREE.Vector4>;
    uTailBend: THREE.IUniform<number>;
    uCone: THREE.IUniform<THREE.Vector3>;
    uFlipRotation: THREE.IUniform<THREE.Vector2>;
    uTrim: THREE.IUniform<THREE.Vector3>;
    uStackGap: THREE.IUniform<number>;
    uFront: THREE.IUniform<THREE.Texture>;
    uBack: THREE.IUniform<THREE.Texture>;
    uPattern: THREE.IUniform<THREE.Texture>;
    uSpineContact: THREE.IUniform<THREE.Vector3>;
    uLightDirection: THREE.IUniform<THREE.Vector3>;
    uSheetOrigin: THREE.IUniform<THREE.Vector3>;
}
export declare function createSingleSheet(geometry: THREE.BufferGeometry, front: THREE.Texture, back: THREE.Texture, pattern: THREE.Texture, settings: ResolvedSettings, shading: SheetShading): {
    mesh: SheetMesh;
    uniforms: SingleSheetUniforms;
};
