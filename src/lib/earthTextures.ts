import * as THREE from 'three';

export const GLOBE_RADIUS = 100;

/**
 * Matches vasturiano/three-globe spherical coordinate convention:
 * phi = (90 - lat) deg, theta = (90 - lng) deg around Y axis
 */
export function latLonToVec3(latDeg: number, lonDeg: number, radius = GLOBE_RADIUS): THREE.Vector3 {
  const phi = ((90 - latDeg) * Math.PI) / 180;
  const theta = ((90 - lonDeg) * Math.PI) / 180;
  return new THREE.Vector3(
    radius * Math.sin(phi) * Math.cos(theta),
    radius * Math.cos(phi),
    radius * Math.sin(phi) * Math.sin(theta)
  );
}

export function createVietnamFlagTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const flagCanvas = document.createElement('canvas');
  flagCanvas.width = 1024;
  flagCanvas.height = 682;
  const fCtx = flagCanvas.getContext('2d')!;

  const fGrad = fCtx.createLinearGradient(0, 0, 1024, 682);
  fGrad.addColorStop(0, '#E11D1D');
  fGrad.addColorStop(0.5, '#DA251D');
  fGrad.addColorStop(1, '#B91C1C');
  fCtx.fillStyle = fGrad;
  fCtx.fillRect(0, 0, 1024, 682);

  // Subtle woven silk vertical grain
  fCtx.fillStyle = 'rgba(255,255,255,0.035)';
  for (let x = 0; x < 1024; x += 6) {
    fCtx.fillRect(x, 0, 2, 682);
  }

  // Golden 5-pointed star (#FFCD00)
  const cx = 512;
  const cy = 341;
  const outerR = 205;
  const innerR = outerR * 0.382;
  fCtx.beginPath();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const px = cx + Math.cos(a) * r;
    const py = cy + Math.sin(a) * r;
    if (i === 0) fCtx.moveTo(px, py);
    else fCtx.lineTo(px, py);
  }
  fCtx.closePath();
  fCtx.fillStyle = '#FFCD00';
  fCtx.fill();

  const flagTex = new THREE.CanvasTexture(flagCanvas);
  flagTex.colorSpace = THREE.SRGBColorSpace;
  flagTex.anisotropy = maxAnisotropy;
  return flagTex;
}
