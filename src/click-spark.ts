interface ClickSparkOptions {
    sparkColor?: string
    sparkSize?: number
    sparkRadius?: number
    sparkCount?: number
    duration?: number
    easing?: 'linear' | 'ease-in' | 'ease-out' | 'ease-in-out'
    extraScale?: number
}

interface Spark {
    x: number
    y: number
    angle: number
    startTime: number
}

export class ClickSparkEffect {
    private canvas: HTMLCanvasElement
    private ctx: CanvasRenderingContext2D
    private sparks: Spark[] = []
    private animationId: number | null = null
    private options: Required<ClickSparkOptions>

    constructor(container: HTMLElement, options: ClickSparkOptions = {}) {
        this.options = {
            sparkColor: options.sparkColor || '#ffffff',
            sparkSize: options.sparkSize || 10,
            sparkRadius: options.sparkRadius || 15,
            sparkCount: options.sparkCount || 8,
            duration: options.duration || 400,
            easing: options.easing || 'ease-out',
            extraScale: options.extraScale || 1.0
        }

        // Create canvas
        this.canvas = document.createElement('canvas')
        this.canvas.style.position = 'fixed'
        this.canvas.style.top = '0'
        this.canvas.style.left = '0'
        this.canvas.style.width = '100%'
        this.canvas.style.height = '100%'
        this.canvas.style.pointerEvents = 'none'
        this.canvas.style.zIndex = '9999'

        container.appendChild(this.canvas)

        this.ctx = this.canvas.getContext('2d')!

        // Setup
        this.resizeCanvas()
        this.setupEventListeners()
        this.startAnimation()
    }

    private resizeCanvas() {
        this.canvas.width = window.innerWidth
        this.canvas.height = window.innerHeight
    }

    private setupEventListeners() {
        window.addEventListener('resize', () => this.resizeCanvas())
        document.addEventListener('click', (e) => this.handleClick(e))
    }

    private easeFunc(t: number): number {
        switch (this.options.easing) {
            case 'linear':
                return t
            case 'ease-in':
                return t * t
            case 'ease-in-out':
                return t < 0.5 ? 2 * t * t : -1 + (4 - 2 * t) * t
            default: // ease-out
                return t * (2 - t)
        }
    }

    private handleClick(e: MouseEvent) {
        const x = e.clientX
        const y = e.clientY
        const now = performance.now()

        const newSparks: Spark[] = Array.from({ length: this.options.sparkCount }, (_, i) => ({
            x,
            y,
            angle: (2 * Math.PI * i) / this.options.sparkCount,
            startTime: now
        }))

        this.sparks.push(...newSparks)
    }

    private draw(timestamp: number) {
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height)

        this.sparks = this.sparks.filter((spark: Spark) => {
            const elapsed = timestamp - spark.startTime
            if (elapsed >= this.options.duration) {
                return false
            }

            const progress = elapsed / this.options.duration
            const eased = this.easeFunc(progress)

            const distance = eased * this.options.sparkRadius * this.options.extraScale
            const lineLength = this.options.sparkSize * (1 - eased)

            const x1 = spark.x + distance * Math.cos(spark.angle)
            const y1 = spark.y + distance * Math.sin(spark.angle)
            const x2 = spark.x + (distance + lineLength) * Math.cos(spark.angle)
            const y2 = spark.y + (distance + lineLength) * Math.sin(spark.angle)

            this.ctx.strokeStyle = this.options.sparkColor
            this.ctx.lineWidth = 2
            this.ctx.beginPath()
            this.ctx.moveTo(x1, y1)
            this.ctx.lineTo(x2, y2)
            this.ctx.stroke()

            return true
        })

        this.animationId = requestAnimationFrame((t) => this.draw(t))
    }

    private startAnimation() {
        this.animationId = requestAnimationFrame((t) => this.draw(t))
    }

    public destroy() {
        if (this.animationId) {
            cancelAnimationFrame(this.animationId)
        }
        this.canvas.remove()
    }

    public updateOptions(options: Partial<ClickSparkOptions>) {
        this.options = { ...this.options, ...options }
    }
}
