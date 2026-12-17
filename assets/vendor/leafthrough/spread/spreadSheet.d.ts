import * as THREE from 'three';
import type { ResolvedSettings } from '../options.js';
import type { SharedResources } from '../shared.js';
import { type SheetMesh, type SheetShading, type SheetUniforms } from '../paper/paperMaterial.js';
export declare function createSpreadGeometry(aspect: number): THREE.BufferGeometry;
/** The sheet geometry for `aspect`, shared by the magazines a renderer draws; `release` it when done. */
export declare function sharedSpreadGeometry(shared: SharedResources, aspect: number): {
    geometry: THREE.BufferGeometry<THREE.NormalBufferAttributes, THREE.BufferGeometryEventMap>;
    release: () => void;
};
export interface SpreadSheetUniforms extends SheetUniforms {
    uFlipProgress: THREE.IUniform<number>;
    uWrinkleSide: THREE.IUniform<number>;
    uBendAngle: THREE.IUniform<number>;
    uFold: THREE.IUniform<THREE.Vector2>;
    uCurl: THREE.IUniform<THREE.Vector2>;
    uFlipRotation: THREE.IUniform<THREE.Vector2>;
    uDirection: THREE.IUniform<number>;
    uStackLift: THREE.IUniform<number>;
    uStackGap: THREE.IUniform<number>;
    uFront: THREE.IUniform<THREE.Texture>;
    uBack: THREE.IUniform<THREE.Texture>;
    uPattern: THREE.IUniform<THREE.Texture>;
    uSpineContact: THREE.IUniform<THREE.Vector3>;
    uLightDirection: THREE.IUniform<THREE.Vector3>;
    uSheetOrigin: THREE.IUniform<THREE.Vector3>;
}
export declare function createSpreadSheet(geometry: THREE.BufferGeometry, front: THREE.Texture, back: THREE.Texture, pattern: THREE.Texture, settings: ResolvedSettings, shading: SheetShading): {
    mesh: SheetMesh;
    uniforms: SpreadSheetUniforms;
};
