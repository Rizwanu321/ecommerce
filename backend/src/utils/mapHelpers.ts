// backend/src/utils/mapHelpers.ts - Create this utility file

export function convertMapToObject(
  map: Map<string, string> | Record<string, string>
): Record<string, string> {
  if (map instanceof Map) {
    return Object.fromEntries(map);
  }
  return map;
}

export function isMap(obj: any): obj is Map<string, string> {
  return obj instanceof Map;
}
