// Hands the microphone's sound to the page in small pieces.
registerProcessor('ear', class extends AudioWorkletProcessor { process([[one]]) { if (one) this.port.postMessage(one.slice()); return true; } });
