import { useEffect, useRef } from 'react';

const warnedSources = new Set();

export function useCharacterImages(sources) {
  const imagesRef = useRef({ SE: [], SW: [], NE: [], NW: [] });

  useEffect(() => {
    let cancelled = false;

    Object.entries(sources).forEach(([direction, urls]) => {
      imagesRef.current[direction] = urls.map((url, index) => {
        const image = new Image();
        image.onload = () => {
          if (!cancelled) {
            imagesRef.current[direction][index] = image;
          }
        };
        image.onerror = () => {
          if (!warnedSources.has(url)) {
            warnedSources.add(url);
            console.warn(`Character image failed to load: ${url}`);
          }
        };
        image.src = url;
        return image;
      });
    });

    return () => {
      cancelled = true;
    };
  }, [sources]);

  return imagesRef;
}
