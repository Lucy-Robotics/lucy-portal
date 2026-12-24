/* InMoov's colours and its hat. */
import * as THREE from "three";
import type { URDFRobot } from "urdf-loader";

import { loadGltf } from "../gltf.ts";
import { ROBOT_ASSETS } from "../robotAssets.ts";
import { forEachOwnMesh } from "../robotModel.ts";

const COLORS = { white: "#ebe8e1", shoulder: "#f0731c", ink: "#15161a", iron: "#3a3c42", steel: "#b6b3ae" };
type Paint = keyof typeof COLORS;

/* Mesh names from ranges: "3 83-85" is Texture.003, 083, 084 and 085; number 0 is the bare prefix. */
const numbered = (prefix: string, separator: string, ranges: string) => ranges.split(" ").flatMap((range) => {
    const [from, to = from] = range.split("-").map(Number);
    return Array.from({ length: to - from + 1 }, (_, i) =>
        prefix + (from + i ? separator + String(from + i).padStart(3, "0") : ""));
});

/* The InMoov i2's colours, part by part. The URDF's own are Blender leftovers. */
const PAINTED: Partial<Record<Paint, string[]>> = {
    ink: numbered("Texture", "", "3 15 83-85 132-156 165-166 183-187 197-203 211 221-222 227-231 242 252-253 263-264 267-270"),
    iron: [
        ...numbered("Texture", "", "168-169 172-174 177-179 214-216 218-220 224-226 245-247 249-251 258-260"),
        ...numbered("G564753", "_", "1-5 9 11"),
        ...numbered("G566220", "_", "1-5 8 10"),
    ],
    steel: [...numbered("G564753", "_", "0 6 10 12-20"), ...numbered("G566220", "_", "0 9 11-19")],
};
const PAINT_OF = new Map(Object.entries(PAINTED).flatMap(([paint, names]) => names.map((name) => [name, paint as Paint])));
const SHOULDER_LINKS = /^(left|right)_shoulder_x_link$/;

export function paintInMoov(inmoov: URDFRobot) {
    const material = (paint: Paint) =>
        new THREE.MeshStandardMaterial({ color: COLORS[paint], roughness: 0.6, metalness: 0, flatShading: true });
    const materials: Record<Paint, THREE.Material> = {
        white: material("white"),
        shoulder: material("shoulder"),
        ink: material("ink"),
        iron: material("iron"),
        steel: material("steel"),
    };
    for (const [name, link] of Object.entries(inmoov.links)) {
        forEachOwnMesh(link, (mesh) => {
            const paint = PAINT_OF.get(mesh.name) ?? "white";
            mesh.material = materials[SHOULDER_LINKS.test(name) && paint !== "iron" ? "shoulder" : paint];
        });
    }
}

/* Width relative to the head, how deep the head goes in (share of the hat's height), and its tilt in radians. */
const HAT = { width: 1.95, sink: 0.6, back: -0.14, cock: 0.12 };
const HAT_COLORS = { felt: "#6b4a2b", band: "#3a2716" };

/* "Cowboy hat" by Poly by Google (CC BY 3.0, https://poly.pizza/m/aWzUlZtGLC0), recoloured. */
export async function loadHat() {
    const { scene } = await loadGltf(ROBOT_ASSETS.hat);
    scene.traverse((object) => {
        if (!(object instanceof THREE.Mesh)) return;
        const isBand = object.name === "band" || object.parent?.name === "band";
        object.material = new THREE.MeshStandardMaterial({
            color: isBand ? HAT_COLORS.band : HAT_COLORS.felt,
            roughness: 0.8,
            flatShading: true,
            side: THREE.DoubleSide, // the brim is a single sheet
        });
    });
    return scene;
}

/* Puts the hat on the head, which it then follows. The robot must already stand at its place and size. */
export function wearHat(head: THREE.Object3D, hat: THREE.Object3D) {
    const skull = new THREE.Box3();
    forEachOwnMesh(head, (mesh) => skull.expandByObject(mesh));
    const bounds = new THREE.Box3().setFromObject(hat);
    const size = bounds.getSize(new THREE.Vector3());
    const scale = (skull.getSize(new THREE.Vector3()).x * HAT.width) / size.x;
    const worn = new THREE.Group();
    const fitted = new THREE.Group();
    fitted.add(hat);
    fitted.scale.setScalar(scale);
    fitted.position.copy(bounds.getCenter(new THREE.Vector3()).setY(bounds.min.y)).multiplyScalar(-scale);
    worn.add(fitted);
    worn.position.copy(skull.getCenter(new THREE.Vector3())).setY(skull.max.y - HAT.sink * size.y * scale);
    worn.rotation.set(HAT.back, 0, HAT.cock);
    worn.updateMatrixWorld(true);
    head.attach(worn);
}
