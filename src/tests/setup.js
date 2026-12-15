import '@testing-library/jest-dom';
import { Buffer } from 'node:buffer';
import { webcrypto } from 'node:crypto';
import { types } from 'node:util';

// JSDOM creates ArrayBuffers in a different realm. Node 20 Web Crypto
// may reject those buffers even though browser Web Crypto accepts them.
// Keep actual cryptography; only copy valid byte inputs into a Node Buffer.
// This adapter is test setup only and is never bundled into the application.
if (typeof window !== 'undefined') {
  const nativeSubtle = webcrypto.subtle;
  const subtle = Object.fromEntries(
    ['decrypt', 'deriveBits', 'deriveKey', 'encrypt', 'exportKey', 'generateKey',
      'importKey', 'sign', 'verify', 'wrapKey', 'unwrapKey'].map(name => [
      name, nativeSubtle[name].bind(nativeSubtle),
    ])
  );
  subtle.digest = (algorithm, data) => {
    let bytes;
    if (ArrayBuffer.isView(data) && types.isArrayBuffer(data.buffer)) {
      bytes = new Uint8Array(data.buffer, data.byteOffset, data.byteLength);
    } else if (types.isArrayBuffer(data)) {
      bytes = new Uint8Array(data);
    } else {
      // Preserve native rejection of unsupported inputs.
      return nativeSubtle.digest(algorithm, data);
    }
    return nativeSubtle.digest(algorithm, Buffer.from(bytes));
  };
  const testCrypto = {
    subtle,
    getRandomValues: webcrypto.getRandomValues.bind(webcrypto),
    randomUUID: webcrypto.randomUUID.bind(webcrypto),
  };
  const descriptor = { configurable: true, writable: true, value: testCrypto };
  Object.defineProperty(globalThis, 'crypto', descriptor);
  if (window !== globalThis) Object.defineProperty(window, 'crypto', descriptor);
}

// Mock window.matchMedia for JSDOM
if (typeof window !== 'undefined') {
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    configurable: true,
    value: (query) => ({
      matches: false,
      media: query,
      onchange: null,
      addListener: () => {},
      removeListener: () => {},
      addEventListener: () => {},
      removeEventListener: () => {},
      dispatchEvent: () => false,
    }),
  });
}

// Mock ResizeObserver for JSDOM
if (typeof globalThis.ResizeObserver === 'undefined') {
  globalThis.ResizeObserver = class ResizeObserver {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
}

// Mock HTMLCanvasElement.prototype.getContext for JSDOM to support Monaco Editor rendering
if (typeof HTMLCanvasElement !== 'undefined') {
  HTMLCanvasElement.prototype.getContext = () => ({
    fillRect: () => {},
    clearRect: () => {},
    getImageData: (x, y, w, h) => ({ data: new Array(w * h * 4) }),
    putImageData: () => {},
    createImageData: () => [],
    setTransform: () => {},
    drawImage: () => {},
    save: () => {},
    fillText: () => {},
    restore: () => {},
    beginPath: () => {},
    moveTo: () => {},
    lineTo: () => {},
    closePath: () => {},
    stroke: () => {},
    translate: () => {},
    scale: () => {},
    rotate: () => {},
    arc: () => {},
    fill: () => {},
    measureText: () => ({ width: 0 }),
    transform: () => {},
    rect: () => {},
    clip: () => {},
  });
}
