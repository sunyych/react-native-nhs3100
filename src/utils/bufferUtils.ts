/**
 * Buffer utilities for serialization/deserialization
 * Based on C# DataTransform.cs
 */

/**
 * Convert number to bytes (little-endian)
 */
export function numberToBytes(value: number, byteLength: number): Uint8Array {
  const buffer = new ArrayBuffer(byteLength);
  const view = new DataView(buffer);
  switch (byteLength) {
    case 1:
      view.setUint8(0, value);
      break;
    case 2:
      view.setUint16(0, value, true); // little-endian
      break;
    case 4:
      view.setUint32(0, value, true); // little-endian
      break;
    default:
      throw new Error(`Unsupported byte length: ${byteLength}`);
  }
  return new Uint8Array(buffer);
}

/**
 * Convert bytes to number (little-endian)
 */
export function bytesToNumber(
  bytes: Uint8Array,
  offset: number,
  byteLength: number,
  signed: boolean = false
): number {
  const view = new DataView(
    bytes.buffer,
    bytes.byteOffset + offset,
    byteLength
  );
  switch (byteLength) {
    case 1:
      return signed ? view.getInt8(0) : view.getUint8(0);
    case 2:
      return signed ? view.getInt16(0, true) : view.getUint16(0, true);
    case 4:
      return signed ? view.getInt32(0, true) : view.getUint32(0, true);
    default:
      throw new Error(`Unsupported byte length: ${byteLength}`);
  }
}

/**
 * Serialize a structure to bytes
 * This is a simplified version - in practice, you'd use a more sophisticated approach
 */
export function serializeStruct(struct: Record<string, any>): Uint8Array {
  const parts: Uint8Array[] = [];

  for (const key in struct) {
    const value = struct[key];
    if (typeof value === 'number') {
      // Determine size based on value range
      if (value >= 0 && value <= 0xff) {
        parts.push(numberToBytes(value, 1));
      } else if (value >= 0 && value <= 0xffff) {
        parts.push(numberToBytes(value, 2));
      } else {
        parts.push(numberToBytes(value, 4));
      }
    } else if (value instanceof Uint8Array) {
      parts.push(value);
    } else if (Array.isArray(value)) {
      // Handle nested structures
      for (const item of value) {
        if (typeof item === 'number') {
          parts.push(numberToBytes(item, 2)); // Assume 16-bit for arrays
        }
      }
    } else if (typeof value === 'object' && value !== null) {
      // Recursively serialize nested objects
      parts.push(serializeStruct(value));
    }
  }

  const totalLength = parts.reduce((sum, part) => sum + part.length, 0);
  const result = new Uint8Array(totalLength);
  let offset = 0;
  for (const part of parts) {
    result.set(part, offset);
    offset += part.length;
  }
  return result;
}

/**
 * Deserialize bytes to a structure
 */
export function deserializeStruct<T>(
  bytes: Uint8Array,
  structDef: Record<string, { size: number; signed?: boolean }>
): T {
  const result: any = {};
  let offset = 0;

  for (const key in structDef) {
    const def = structDef[key];
    if (!def) continue;
    result[key] = bytesToNumber(bytes, offset, def.size, def.signed || false);
    offset += def.size;
  }

  return result as T;
}
