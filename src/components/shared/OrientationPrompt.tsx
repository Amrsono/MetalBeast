import React, { useState, useEffect } from 'react'

export function OrientationPrompt() {
    const [isMobilePortrait, setIsMobilePortrait] = useState(false)

    useEffect(() => {
        const checkOrientation = () => {
            const isMobile = /iPhone|iPad|iPod|Android/i.test(navigator.userAgent)
            const isPortrait = window.innerHeight > window.innerWidth
            setIsMobilePortrait(isMobile && isPortrait)
        }

        checkOrientation()
        window.addEventListener('resize', checkOrientation)
        window.addEventListener('orientationchange', checkOrientation)

        return () => {
            window.removeEventListener('resize', checkOrientation)
            window.removeEventListener('orientationchange', checkOrientation)
        }
    }, [])

    if (!isMobilePortrait) return null

    return (
        <div className="orientation-overlay portrait-show mobile-only">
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
