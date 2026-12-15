import React, { useEffect, useRef, useState } from 'react';

interface ResponsiveBoxProps {
    children: React.ReactNode;
    designWidth?: number; // Default desktop width of the inner widget
    className?: string;
}

export const ResponsiveBox: React.FC<ResponsiveBoxProps> = ({
    children,
    designWidth = 1024,
    className = '',
}) => {
    const containerRef = useRef<HTMLDivElement>(null);
    const contentRef = useRef<HTMLDivElement>(null);
    const [scale, setScale] = useState(1);
    const [scaledHeight, setScaledHeight] = useState<number | 'auto'>('auto');

    useEffect(() => {
        const updateScale = () => {
            if (!containerRef.current || !contentRef.current) return;
            const availableWidth = containerRef.current.offsetWidth;

            if (availableWidth < designWidth) {
                const nextScale = availableWidth / designWidth;
                setScale(nextScale);
                setScaledHeight(contentRef.current.scrollHeight * nextScale);
            } else {
                setScale(1);
                setScaledHeight('auto');
            }
        };

        updateScale();
        const observer = new ResizeObserver(updateScale);
        if (containerRef.current) observer.observe(containerRef.current);
        if (contentRef.current) observer.observe(contentRef.current);

        return () => observer.disconnect();
    }, [designWidth]);

    return (
        <div
            ref={containerRef}
            className={`w-full overflow-hidden ${className}`}
            style={{ height: scaledHeight }}
        >
            <div
                ref={contentRef}
                style={{
                    width: scale < 1 ? `${designWidth}px` : '100%',
                    transform: scale < 1 ? `scale(${scale})` : 'none',
                    transformOrigin: 'top left',
                }}
            >
                {children}
            </div>
        </div>
    );
};
