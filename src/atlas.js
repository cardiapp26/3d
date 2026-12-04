// Exact names from the existing local cardiovascular.glb. Source coordinates stay intact.
// This file maps identities, never invents centerlines or labels a whole artery as a leaflet.
export const ATLAS_URL = '/models/cardiovascular.glb';
export const ATLAS_SHA256 = '05f373a294ab809b9a628bc1474a66028642997330fddc553a33d4ac6409b757';
const entry = (id, layer, color, system = null, veinGroup = null) => ({ id, layer, color, system, veinGroup });
export const atlasParts = {
  'Left atrium': entry('la','chambers',0x801f1d),
  'Right atrium': entry('ra','chambers',0x781b19),
  'Left ventricle': entry('lv','chambers',0x6c1514),
  'Right ventricle': entry('rv','chambers',0x771918),
  'Ascending aorta': entry('aorta','vessels',0x9c362e),
  'Aortic arch': entry('aorta','vessels',0x9c362e),
  'Pulmonary trunk': entry('pa','vessels',0x4b7791),
  'Bifurcation of pulmonary trunk': entry('pa','vessels',0x4b7791),
  'Left pulmonary artery': entry('pa','vessels',0x4b7791),
  'Right pulmonary artery': entry('pa','vessels',0x4b7791),
  'Superior vena cava': entry('svc','vessels',0x3d6680,'veins'),
  'Inferior vena cava': entry('ivc','vessels',0x3d6680,'veins'),
  'Left superior pulmonary vein': entry('lspv','vessels',0x943d38,'veins','pv'),
  'Left inferior pulmonary vein': entry('lipv','vessels',0x943d38,'veins','pv'),
  'Right superior pulmonary vein': entry('rspv','vessels',0x943d38,'veins','pv'),
  'Right inferior pulmonary vein': entry('ripv','vessels',0x943d38,'veins','pv'),
  'Left coronary artery': entry('lm','coronaries',0xd9834e,'left'),
  'Anterior interventricular artery': entry('lad','coronaries',0xce7240,'left'),
  'Circumflex artery of heart': entry('lcx','coronaries',0xc2673a,'left'),
  'Right coronary artery': entry('rca','coronaries',0xd67c48,'right'),
  'Right inferolateral branch of right coronary artery': entry('rpl','coronaries',0xd67c48,'right'),
  'Septal branches of anterior interventricular artery': entry('septal','coronaries',0xce7240,'left'),
  'Coronary sinus': entry('cs','coronaries',0x356d8c,'veins','cardiac-veins'),
  'Great cardiac vein': entry('gcv','coronaries',0x4682a3,'veins','cardiac-veins'),
  'Middle cardiac vein': entry('mcv','coronaries',0x4682a3,'veins','cardiac-veins'),
  'Inferior vein of left ventricle': entry('piv','coronaries',0x4682a3,'veins','cardiac-veins'),
  "Inferior vein of left ventricle (//Posterior '')": entry('piv','coronaries',0x4682a3,'veins','cardiac-veins'),
  'Left coronary leaflet': entry('lcc','valves',0xe0d8c8),
  'Right coronary leaflet': entry('rcc','valves',0xe6dfd1),
  'Non-coronary leaflet': entry('ncc','valves',0xd8cfbe),
  'Anterior semilunar leaflet of pulmonary valve': entry('pulmonary-valve','valves',0xe2dacb),
  'Left semilunar leaflet of pulmonary valve': entry('pulmonary-valve','valves',0xe2dacb),
  'Right semilunar leaflet of pulmonary valve': entry('pulmonary-valve','valves',0xe2dacb),
  'Posterior leaflet of left atrioventricular valve': { ...entry('mitral','valves',0xe5ded0), leaflet: 'posterior' },
  'Septal leaflet of right atrioventricular valve': { ...entry('tricuspid','valves',0xe5ded0), leaflet: 'septal' },
  'Inferior leaflet of right atrioventricular valve': { ...entry('tricuspid','valves',0xe5ded0), leaflet: 'inferior' },
  'Anterior papillary muscle of right ventricle': entry('rv-papillary','valves',0x701615),
  'Inferior papillary muscle of right ventricle': entry('rv-papillary','valves',0x701615),
  'Septal papillary muscle of right ventricle': entry('rv-papillary','valves',0x701615),
  'Inferior papillary muscle of left ventricle': entry('lv-papillary','valves',0x701615),
};
export function normalizeAtlasName(name) { return name.toLowerCase().replace(/[^a-z0-9]/g,''); }
export const normalizedParts = new Map(Object.entries(atlasParts).map(([name,data])=>[normalizeAtlasName(name),{...data,sourceName:name}]));
