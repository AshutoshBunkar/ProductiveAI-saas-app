/**
 * pcm-processor.js — AudioWorkletProcessor
 *
 * Loaded via audioContext.audioWorklet.addModule('/worklets/pcm-processor.js').
 * Converts Float32 Web Audio frames → Int16 PCM and posts 50 ms chunks
 * back to the main thread as transferable ArrayBuffers.
 *
 * AssemblyAI Universal Streaming requires PCM16 mono 16 kHz,
 * 50–1000 ms per binary WS frame.
 */

const CHUNK_MS = 50;

class PcmProcessor extends AudioWorkletProcessor {
  constructor() {
    super();
    // Buffer accumulates samples until we have a full 50-ms chunk
    this._buffer = [];
    // sampleRate is available as a global in the AudioWorklet scope
    this._samplesPerChunk = Math.floor((sampleRate * CHUNK_MS) / 1000);
  }

  process(inputs) {
    const input = inputs[0];
    if (!input || !input[0]) return true;

    const channelData = input[0]; // Float32Array, mono

    for (let i = 0; i < channelData.length; i++) {
      this._buffer.push(channelData[i]);
    }

    // Flush complete 50-ms chunks
    while (this._buffer.length >= this._samplesPerChunk) {
      const chunk = this._buffer.splice(0, this._samplesPerChunk);

      // Convert Float32 → Int16
      const int16 = new Int16Array(chunk.length);
      for (let i = 0; i < chunk.length; i++) {
        // Clamp to [-1, 1] then scale to Int16 range
        const s = Math.max(-1, Math.min(1, chunk[i]));
        int16[i] = s < 0 ? s * 0x8000 : s * 0x7fff;
      }

      // Transfer the underlying buffer to avoid a copy
      this.port.postMessage(int16.buffer, [int16.buffer]);
    }

    return true; // Keep processor alive
  }
}

registerProcessor('pcm-processor', PcmProcessor);
