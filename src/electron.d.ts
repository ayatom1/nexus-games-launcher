declare global {
    interface Window {
        electronAPI: {
            minimize: () => void
            maximize: () => void
            close: () => void
            selectDirectory: () => Promise<string | null>
        }
    }
}

export { }
