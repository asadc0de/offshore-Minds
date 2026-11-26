import { useEffect, useRef, useState } from 'react';

const Reveal = ({ children, delay = 0, width, height, className = "" }) => {
    const ref = useRef(null);
    const [isVisible, setIsVisible] = useState(false);

    // If width is explicitly passed, use it. Otherwise, if className has 'w-full', don't force 'fit-content' inline.
    const resolvedWidth = width ?? (className.includes('w-full') ? '100%' : 'fit-content');
    const resolvedHeight = height ?? (className.includes('h-full') ? '100%' : undefined);

    useEffect(() => {
        const observer = new IntersectionObserver(
            ([entry]) => {
                if (entry.isIntersecting) {
                    setIsVisible(true);
                    observer.unobserve(entry.target);
                }
            },
            {
                root: null,
                rootMargin: "0px",
                threshold: 0.1,
            }
        );

        if (ref.current) {
            observer.observe(ref.current);
        }

        // Safety timeout so elements are never permanently hidden if observer is delayed in nested containers
        const fallbackTimer = setTimeout(() => {
            setIsVisible(true);
        }, 1200);

        return () => {
            clearTimeout(fallbackTimer);
            if (ref.current) {
                observer.unobserve(ref.current);
            }
        };
    }, []);

    return (
        <div
            ref={ref}
            style={{ width: resolvedWidth, height: resolvedHeight }}
            className={`transition-all duration-1000 ease-out transform ${isVisible ? 'translate-y-0 opacity-100' : 'translate-y-10 opacity-0'} ${resolvedHeight === '100%' || className.includes('h-full') ? 'h-full' : ''} ${className}`}
        >
            <div
                style={{ transitionDelay: `${delay}ms` }}
                className={`${resolvedHeight === '100%' || className.includes('h-full') ? 'h-full flex flex-col' : ''} ${resolvedWidth === '100%' || className.includes('w-full') ? 'w-full' : ''}`}
            >
                {children}
            </div>
        </div>
    );
};

export default Reveal;
