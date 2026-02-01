interface GooeyNavOptions {
    animationTime?: number
    particleCount?: number
    particleDistances?: [number, number]
    particleR?: number
    timeVariance?: number
    colors?: number[]
}

interface Particle {
    start: [number, number]
    end: [number, number]
    time: number
    scale: number
    color: number
    rotate: number
}

export class GooeyNavEffect {
    private container: HTMLElement
    private filterEffect: HTMLSpanElement
    private textEffect: HTMLSpanElement
    private options: Required<GooeyNavOptions>
    private activeElement: HTMLElement | null = null

    constructor(container: HTMLElement, options: GooeyNavOptions = {}) {
        this.container = container
        this.options = {
            animationTime: options.animationTime || 600,
            particleCount: options.particleCount || 15,
            particleDistances: options.particleDistances || [90, 10],
            particleR: options.particleR || 100,
            timeVariance: options.timeVariance || 300,
            colors: options.colors || [1, 2, 3, 1, 2, 3, 1, 4]
        }

        // Create effect elements
        this.filterEffect = document.createElement('span')
        this.filterEffect.className = 'gooey-effect gooey-filter'

        this.textEffect = document.createElement('span')
        this.textEffect.className = 'gooey-effect gooey-text'

        this.container.appendChild(this.filterEffect)
        this.container.appendChild(this.textEffect)
    }

    private noise(n = 1): number {
        return n / 2 - Math.random() * n
    }

    private getXY(distance: number, pointIndex: number, totalPoints: number): [number, number] {
        const angle = ((360 + this.noise(8)) / totalPoints) * pointIndex * (Math.PI / 180)
        return [distance * Math.cos(angle), distance * Math.sin(angle)]
    }

    private createParticle(i: number, t: number, d: [number, number], r: number): Particle {
        let rotate = this.noise(r / 10)
        return {
            start: this.getXY(d[0], this.options.particleCount - i, this.options.particleCount),
            end: this.getXY(d[1] + this.noise(7), this.options.particleCount - i, this.options.particleCount),
            time: t,
            scale: 1 + this.noise(0.2),
            color: this.options.colors[Math.floor(Math.random() * this.options.colors.length)],
            rotate: rotate > 0 ? (rotate + r / 20) * 10 : (rotate - r / 20) * 10
        }
    }

    private makeParticles(element: HTMLElement) {
        const d = this.options.particleDistances
        const r = this.options.particleR
        const bubbleTime = this.options.animationTime * 2 + this.options.timeVariance
        element.style.setProperty('--time', `${bubbleTime}ms`)

        for (let i = 0; i < this.options.particleCount; i++) {
            const t = this.options.animationTime * 2 + this.noise(this.options.timeVariance * 2)
            const p = this.createParticle(i, t, d, r)
            element.classList.remove('active')

            setTimeout(() => {
                const particle = document.createElement('span')
                const point = document.createElement('span')
                particle.classList.add('gooey-particle')
                particle.style.setProperty('--start-x', `${p.start[0]}px`)
                particle.style.setProperty('--start-y', `${p.start[1]}px`)
                particle.style.setProperty('--end-x', `${p.end[0]}px`)
                particle.style.setProperty('--end-y', `${p.end[1]}px`)
                particle.style.setProperty('--time', `${p.time}ms`)
                particle.style.setProperty('--scale', `${p.scale}`)
                particle.style.setProperty('--color', `var(--gooey-color-${p.color}, white)`)
                particle.style.setProperty('--rotate', `${p.rotate}deg`)

                point.classList.add('gooey-point')
                particle.appendChild(point)
                element.appendChild(particle)

                requestAnimationFrame(() => {
                    element.classList.add('active')
                })

                setTimeout(() => {
                    try {
                        element.removeChild(particle)
                    } catch {
                        // Ignore
                    }
                }, t)
            }, 30)
        }
    }

    private updateEffectPosition(element: HTMLElement) {
        const containerRect = this.container.getBoundingClientRect()
        const pos = element.getBoundingClientRect()

        const styles = {
            left: `${pos.x - containerRect.x}px`,
            top: `${pos.y - containerRect.y}px`,
            width: `${pos.width}px`,
            height: `${pos.height}px`
        }

        Object.assign(this.filterEffect.style, styles)
        Object.assign(this.textEffect.style, styles)
        this.textEffect.innerText = element.innerText
    }

    public activate(element: HTMLElement) {
        if (this.activeElement === element) return

        this.activeElement = element
        this.updateEffectPosition(element)

        // Clear old particles
        const particles = this.filterEffect.querySelectorAll('.gooey-particle')
        particles.forEach(p => this.filterEffect.removeChild(p))

        // Animate text
        this.textEffect.classList.remove('active')
        void this.textEffect.offsetWidth // Force reflow
        this.textEffect.classList.add('active')

        // Create particles
        this.makeParticles(this.filterEffect)
    }

    public destroy() {
        this.filterEffect.remove()
        this.textEffect.remove()
    }
}
