"use strict";
// backend/src/utils/mapHelpers.ts - Create this utility file
Object.defineProperty(exports, "__esModule", { value: true });
exports.convertMapToObject = convertMapToObject;
exports.isMap = isMap;
function convertMapToObject(map) {
    if (map instanceof Map) {
        return Object.fromEntries(map);
    }
    return map;
}
function isMap(obj) {
    return obj instanceof Map;
}
