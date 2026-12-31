const stockfish = require('stockfish');

const ALLOWED_COMMANDS = /^(uci|isready|ucinewgame|setoption|position|go|stop|ponderhit)(\s|$)/;

class StockfishEngine {
  constructor() {
    this.engine = null;
    this.ready = false;
    this.listeners = new Set();
    this.readyWaiters = [];
  }

  onLine(listener) {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  emit(line) {
    for (const listener of this.listeners) listener(line);
  }

  handleOutput(chunk) {
    for (const raw of String(chunk).split(/\r?\n/)) {
      // Emscripten can flush re-entrant engine output without a newline between lines.
      const lines = raw.trim()
        .split(/(?=(?:uciok|readyok|bestmove|info depth|info string)\b)/)
        .map((s) => s.trim())
        .filter(Boolean);
      for (const line of lines) {
        this.emit(line);
        // Defer replying so the engine finishes flushing before new commands are queued.
        if (line === 'uciok') setImmediate(() => this.engine.processCommand('isready'));
        if (line === 'readyok') setImmediate(() => this.markReady());
      }
    }
  }

  start() {
    if (this.engine) {
      return this.ready ? Promise.resolve() : new Promise((resolve) => this.readyWaiters.push(resolve));
    }

    this.ready = false;
    this.engine = stockfish('lite-single', (chunk) => this.handleOutput(chunk));
    this.engine.processCommand('uci');

    return new Promise((resolve) => this.readyWaiters.push(resolve));
  }

  markReady() {
    this.ready = true;
    while (this.readyWaiters.length) this.readyWaiters.shift()();
  }

  async send(command) {
    if (typeof command !== 'string' || command.length > 4096 || !ALLOWED_COMMANDS.test(command.trim())) {
      throw new Error('Invalid UCI command');
    }
    await this.start();
    // stockfish.js queues "go" behind other commands and waits for isready.
    this.engine.processCommand(command.trim());
  }

  async stop() {
    if (!this.engine || !this.ready) return;
    this.engine.processCommand('stop');
  }

  terminate() {
    if (this.engine) {
      // stockfish.js calls process.exit() on "quit", so never send it in the main process.
      this.engine.listener = null;
      this.engine = null;
    }
    this.ready = false;
    this.readyWaiters.length = 0;
  }
}

module.exports = { StockfishEngine };
