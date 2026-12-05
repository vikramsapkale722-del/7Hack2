/**
 * In-memory store for the latest generated study materials (no database in this phase).
 * Capped at 30 recent items so memory stays bounded.
 */

const MAX_ITEMS = 30;
const materialsMap = new Map();

export function saveGeneratedMaterial(material) {
  if (!material || !material.id) return null;
  if (materialsMap.has(material.id)) {
    materialsMap.delete(material.id);
  }
  materialsMap.set(material.id, material);

  while (materialsMap.size > MAX_ITEMS) {
    const oldestKey = materialsMap.keys().next().value;
    materialsMap.delete(oldestKey);
  }
  return material;
}

export function getGeneratedMaterial(id) {
  return materialsMap.get(id) || null;
}

