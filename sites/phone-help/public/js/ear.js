// Hands the microphone's sound to the page, about twenty pieces a second.
registerProcessor('ear', class extends AudioWorkletProcessor {
  all = new Float32Array(2048); n = 0;
  process([[one]]) {
    if (!one) return true;
    this.all.set(one, this.n); this.n += one.length;
    if (this.n + one.length > 2048) { this.port.postMessage(this.all.slice(0, this.n)); this.n = 0; }
    return true;
  }
});
