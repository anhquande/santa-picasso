/* Đo tiếng vỗ tay / hò hét bằng micro.
   Điểm = tổng (độ to vượt trên tiếng ồn nền, tính bằng dB) x thời gian (giây).
   Ví dụ cả phòng vỗ tay to hơn nền ~20 dB trong 5 giây ≈ 100 "tiếng vỗ tay". */
(function () {
  class Applause {
    [key: string]: any;
    async init() {
      if (this.an) return;
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false },
      });
      this.ac = new (window.AudioContext || window.webkitAudioContext)();
      const src = this.ac.createMediaStreamSource(stream);
      this.an = this.ac.createAnalyser();
      this.an.fftSize = 2048;
      src.connect(this.an);
      this.buf = new Float32Array(this.an.fftSize);
      this.floor = -60;
    }
    level() {
      // dB (âm), 0 = to tối đa
      this.an.getFloatTimeDomainData(this.buf);
      let s = 0;
      for (let i = 0; i < this.buf.length; i++) s += this.buf[i] * this.buf[i];
      return 20 * Math.log10(Math.sqrt(s / this.buf.length) + 1e-9);
    }
    async calibrate(ms = 1500) {
      // đo tiếng ồn nền khi mọi người im lặng
      if (this.ac.state === 'suspended') await this.ac.resume();
      const vals: any = [];
      const t0 = performance.now();
      await new Promise<void>((r) => {
        const iv = setInterval(() => {
          vals.push(this.level());
          if (performance.now() - t0 > ms) {
            clearInterval(iv);
            r();
          }
        }, 40);
      });
      vals.sort((a: any, b: any) => a - b);
      this.floor = Math.max(-80, vals[Math.floor(vals.length / 2)]);
      return this.floor;
    }
    async measure(ms: any, onTick: any) {
      // trả về {claps, peak}
      if (this.ac.state === 'suspended') await this.ac.resume();
      return new Promise((r) => {
        let score = 0,
          peak = 0,
          last = performance.now();
        const t0 = last;
        const iv = setInterval(() => {
          const now = performance.now(),
            dt = (now - last) / 1000;
          last = now;
          const above = Math.max(0, this.level() - this.floor - 3); // bỏ qua 3dB dao động
          score += above * dt;
          peak = Math.max(peak, above);
          onTick && onTick({ claps: Math.round(score), above, remain: Math.max(0, ms - (now - t0)) });
          if (now - t0 >= ms) {
            clearInterval(iv);
            r({ claps: Math.round(score), peak: Math.round(peak) });
          }
        }, 50);
      });
    }
  }
  window.Applause = Applause;
})();
