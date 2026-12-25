// The cardiovascular atlas in node, for unit tests that measure on the real meshes.
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import vm from 'node:vm';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const file = path => new URL(`../../${path}`, import.meta.url);
const arrayBuffer = bytes => bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);

/** Draco decoder without a worker, with the one method GLTFLoader calls. */
async function dracoLoader() {
  const sandbox = { module: { exports: {} }, exports: {}, require: createRequire(import.meta.url), process, console, __dirname: file('public/draco').pathname, TextDecoder, setTimeout, clearTimeout };
  vm.runInNewContext(readFileSync(file('public/draco/draco_decoder.js'), 'utf8'), sandbox);
  const draco = await sandbox.module.exports(), decoder = new draco.Decoder();
  const geometryOf = (data, attributeId) => {
    const buffer = new draco.DecoderBuffer(), mesh = new draco.Mesh(), values = new draco.DracoFloat32Array(), face = new draco.DracoInt32Array();
    buffer.Init(new Int8Array(data), data.byteLength);
    if (!decoder.DecodeBufferToMesh(buffer, mesh).ok()) throw new Error('Draco could not decode a mesh of the atlas');
    decoder.GetAttributeFloatForAllPoints(mesh, decoder.GetAttributeByUniqueId(mesh, attributeId), values);
    const position = Float32Array.from({ length: values.size() }, (_, i) => values.GetValue(i)), index = [];
    for (let f = 0; f < mesh.num_faces(); f++) { decoder.GetFaceFromMesh(mesh, f, face); index.push(face.GetValue(0), face.GetValue(1), face.GetValue(2)); }
    [buffer, mesh, values, face].forEach(item => draco.destroy(item));
    return new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(position, 3)).setIndex(index);
  };
  return { preload() { return this; }, decodeDracoFile(data, done, ids) { done(geometryOf(data, ids.position)); } };
}

/** The atlas as GLTFLoader gives it in the browser. */
export async function loadAtlas() {
  return new GLTFLoader().setDRACOLoader(await dracoLoader()).parseAsync(arrayBuffer(readFileSync(file('public/models/cardiovascular.glb'))), '');
}
