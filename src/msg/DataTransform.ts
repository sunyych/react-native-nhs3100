/**
 * Data transformation utilities for serialization/deserialization
 * Based on C# DataTransform.cs
 */

import * as types from '../protocol/types';
import { numberToBytes, bytesToNumber } from '../utils/bufferUtils';

/**
 * Serialize a structure to bytes (little-endian, packed)
 */
export function serialize<T>(obj: T): Uint8Array {
  const parts: Uint8Array[] = [];

  // Handle different types
  if (typeof obj === 'number') {
    // Default to 32-bit for numbers
    return numberToBytes(obj, 4);
  }

  if (obj instanceof Uint8Array || obj instanceof ArrayBuffer) {
    return new Uint8Array(obj);
  }

  if (Array.isArray(obj)) {
    // Serialize array elements
    for (const item of obj) {
      if (typeof item === 'number') {
        parts.push(numberToBytes(item, 2)); // Assume 16-bit for array elements
      }
    }
    const result = new Uint8Array(parts.reduce((sum, p) => sum + p.length, 0));
    let offset = 0;
    for (const part of parts) {
      result.set(part, offset);
      offset += part.length;
    }
    return result;
  }

  // Handle objects/interfaces
  if (typeof obj === 'object' && obj !== null) {
    const struct = obj as Record<string, any>;
    const orderedKeys = Object.keys(struct);

    for (const key of orderedKeys) {
      const value = struct[key];

      if (typeof value === 'number') {
        // Determine size based on type hints or value range
        let size = 4; // default
        if (
          key.includes('byte') ||
          key.includes('Byte') ||
          (value >= 0 && value <= 0xff)
        ) {
          size = 1;
        } else if (
          key.includes('short') ||
          key.includes('Short') ||
          key.includes('ushort') ||
          key.includes('Ushort') ||
          (value >= 0 && value <= 0xffff)
        ) {
          size = 2;
        }
        parts.push(numberToBytes(value, size));
      } else if (value instanceof Uint8Array) {
        parts.push(value);
      } else if (Array.isArray(value)) {
        // Handle array fields
        for (const item of value) {
          if (typeof item === 'number') {
            parts.push(numberToBytes(item, 2));
          }
        }
      } else if (typeof value === 'object' && value !== null) {
        // Recursively serialize nested structures
        parts.push(serialize(value));
      }
    }

    const result = new Uint8Array(parts.reduce((sum, p) => sum + p.length, 0));
    let offset = 0;
    for (const part of parts) {
      result.set(part, offset);
      offset += part.length;
    }
    return result;
  }

  throw new Error(`Cannot serialize type: ${typeof obj}`);
}

/**
 * Deserialize bytes to a structure
 */
export function deserialize<T>(
  bytes: Uint8Array,
  structDef: {
    [key: string]: {
      size: number;
      signed?: boolean;
      type?: 'number' | 'array' | 'struct';
      arraySize?: number;
      structDef?: any;
    };
  }
): T {
  const result: any = {};
  let offset = 0;

  for (const key in structDef) {
    const def = structDef[key];
    if (!def) continue;

    if (def.type === 'array' && def.arraySize !== undefined) {
      const array: number[] = [];
      for (let i = 0; i < def.arraySize; i++) {
        array.push(bytesToNumber(bytes, offset, def.size, def.signed || false));
        offset += def.size;
      }
      result[key] = array;
    } else if (def.type === 'struct' && def.structDef) {
      const structSize = Object.values(def.structDef).reduce(
        (sum: number, d: any) => sum + d.size,
        0
      );
      result[key] = deserialize(
        bytes.slice(offset, offset + structSize),
        def.structDef
      );
      offset += structSize;
    } else {
      result[key] = bytesToNumber(bytes, offset, def.size, def.signed || false);
      offset += def.size;
    }
  }

  return result as T;
}

/**
 * Combine multiple byte arrays
 */
export function combine(...arrays: Uint8Array[]): Uint8Array {
  const totalLength = arrays.reduce((sum, arr) => sum + arr.length, 0);
  const result = new Uint8Array(totalLength);
  let offset = 0;
  for (const arr of arrays) {
    result.set(arr, offset);
    offset += arr.length;
  }
  return result;
}

/**
 * Serialize MimePayloadHeader
 */
export function serializeMimePayloadHeader(
  header: types.MimePayloadHeader
): Uint8Array {
  const result = new Uint8Array(2);
  result[0] = header.msgId;
  result[1] = header.direction;
  return result;
}

/**
 * Deserialize MimePayloadHeader
 */
export function deserializeMimePayloadHeader(
  bytes: Uint8Array
): types.MimePayloadHeader {
  return {
    msgId: bytes[0] ?? 0,
    direction: bytes[1] ?? 0,
  };
}
