import React, { useState, useEffect } from 'react'

export function OrientationPrompt() {
    const [showPrompt, setShowPrompt] = useState(false)

    useEffect(() => {
        const checkOrientation = () => {
            const w = window.innerWidth
            const h = window.innerHeight
            const isPortrait = h > w

            // Show for: mobile devices OR tablet-sized screens (768–1366px) in portrait
            const isMobileUA = /iPhone|iPad|iPod|Android/i.test(navigator.userAgent)
            const isTabletSize = w >= 600 && w <= 1366
            const isSmallPortrait = w < 768

            setShowPrompt(isPortrait && (isMobileUA || isTabletSize || isSmallPortrait))
        }

        checkOrientation()
        window.addEventListener('resize', checkOrientation)
        window.addEventListener('orientationchange', checkOrientation)

        return () => {
            window.removeEventListener('resize', checkOrientation)
            window.removeEventListener('orientationchange', checkOrientation)
        }
    }, [])

    if (!showPrompt) return null

    return (
        <div className="orientation-overlay">
            <div className="orientation-icon">📱</div>
            <div className="orientation-text">
                BEAST V2 IS BEST IN LANDSCAPE
            </div>
            <p className="mt-4 text-text-muted text-sm font-mono">
                Please rotate your device for the full DAW experience.
            </p>
        </div>
    )
}
