import { Leva, useControls } from 'leva';
import { useEffect } from 'react';
import { shaderConfig } from '../../lib/scrollBridge';

export function ShaderDebugLeva() {
  const values = useControls('JackDEV Shader Lab', {
    rippleStrength: { value: shaderConfig.rippleStrength, min: 0, max: 2.5, step: 0.05 },
    rgbShift: { value: shaderConfig.rgbShift, min: 0, max: 3, step: 0.05 },
    grainAlpha: { value: shaderConfig.grainAlpha, min: 0, max: 0.1, step: 0.002 },
    waveSpeed: { value: shaderConfig.waveSpeed, min: 0.2, max: 2.5, step: 0.05 },
    asciiDensity: { value: shaderConfig.asciiDensity, min: 18, max: 84, step: 2 },
  });

  useEffect(() => {
    shaderConfig.rippleStrength = values.rippleStrength;
    shaderConfig.rgbShift = values.rgbShift;
    shaderConfig.grainAlpha = values.grainAlpha;
    shaderConfig.waveSpeed = values.waveSpeed;
    shaderConfig.asciiDensity = values.asciiDensity;
  }, [values]);

  return (
    <div data-testid="leva-shader-debug" className="fixed right-3 bottom-3 z-[85]">
      <Leva
        fill
        flat
        titleBar={{ title: 'Shader Debug (?debug=shader)' }}
      />
    </div>
  );
}
