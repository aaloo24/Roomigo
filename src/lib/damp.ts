// A spring that settles without bouncing. It is solved exactly, so 60 and 120 Hz screens move the same way.
export class Damp {
  velocity = 0
  target: number

  constructor(
    public value: number,
    private readonly speed: number,
  ) {
    this.target = value
  }

  step(dt: number) {
    const decay = Math.exp(-this.speed * dt)
    const distance = this.value - this.target
    const push = this.velocity + this.speed * distance
    this.value = this.target + (distance + push * dt) * decay
    this.velocity = (this.velocity - this.speed * push * dt) * decay
  }
}
