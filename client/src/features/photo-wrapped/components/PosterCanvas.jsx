import { RouteDecoration } from './RouteDecoration.jsx';
import { ClassicCollage } from '../layouts/ClassicCollage.jsx';
import { MinimalEditorial } from '../layouts/MinimalEditorial.jsx';
import { PerformanceFocus } from '../layouts/PerformanceFocus.jsx';

export function PosterCanvas({
  photoUrl,
  year,
  stats,
  records,
  routes,
  routeStats,
  layout = 'classic-collage',
  customization,
  canvasWidth = 540,
  canvasHeight = 960,
}) {
  const overlayAlpha = (customization.overlayIntensity ?? 38) / 100;
  const showPhoto = customization.showPhoto !== false;
  const showStats = customization.showStats !== false;

  return (
    <div className="relative w-full h-full bg-[#090909] text-white overflow-hidden">
      {/* Full-bleed Personal Photo */}
      {showPhoto && photoUrl ? (
        <img
          src={photoUrl}
          alt="Personal athletic portrait"
          className="absolute inset-0 w-full h-full object-cover"
          style={{
            objectPosition: `${customization.posX ?? 50}% ${customization.posY ?? 35}%`,
            transform: `scale(${customization.zoom ?? 1})`,
            transformOrigin: `${customization.posX ?? 50}% ${customization.posY ?? 35}%`,
            filter: `brightness(${customization.brightness ?? 100}%) contrast(${
              customization.contrast ?? 105
            }%)`,
          }}
        />
      ) : (
        <div className="absolute inset-0 bg-gradient-to-br from-[#1D1D1D] via-[#141414] to-[#090909]" />
      )}

      {/* Edge-weighted dark gradient so text is crisp while preserving face clarity */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background: `linear-gradient(180deg, rgba(9,9,9,${Math.min(
            0.85,
            overlayAlpha + 0.18
          )}) 0%, rgba(9,9,9,${overlayAlpha * 0.35}) 45%, rgba(9,9,9,${Math.min(
            0.9,
            overlayAlpha + 0.25
          )}) 100%)`,
        }}
      />

      {/* Full-Year GPS Route Map Visualization */}
      <RouteDecoration
        routes={routes}
        customization={customization}
        canvasWidth={canvasWidth}
        canvasHeight={canvasHeight}
      />

      {/* Selected Layout Overlay */}
      {showStats &&
        (layout === 'minimal-editorial' ? (
          <MinimalEditorial
            year={year}
            stats={stats}
            routeStats={routeStats}
            customization={customization}
          />
        ) : layout === 'performance-focus' ? (
          <PerformanceFocus
            year={year}
            stats={stats}
            routeStats={routeStats}
            customization={customization}
          />
        ) : (
          <ClassicCollage
            year={year}
            stats={stats}
            records={records}
            routeStats={routeStats}
            customization={customization}
          />
        ))}
    </div>
  );
}
