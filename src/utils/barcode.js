/**
 * Barcode rendering utility (generates Code128-B SVG paths)
 * Enables visual barcode generation without external npm dependencies.
 */

// Code128-B character patterns (widths of bars and spaces)
const CODE128_PATTERNS = [
  '212222', '222122', '222221', '121223', '121322', '131222', '122213', '122312', '132212', '221213',
  '221312', '231212', '112232', '122132', '122231', '113222', '123122', '123221', '223211', '221132',
  '221231', '213212', '223112', '312131', '311222', '321122', '321221', '312212', '322112', '322211',
  '212123', '212321', '232121', '111323', '131123', '131321', '112313', '132113', '132311', '211313',
  '231113', '231311', '112133', '112331', '132131', '113123', '113321', '133121', '313121', '211331',
  '231131', '213113', '213311', '213131', '311123', '311321', '331121', '312113', '312311', '332111',
  '314111', '221411', '431111', '111224', '111422', '121124', '121421', '141122', '141221', '112214',
  '112412', '122114', '122411', '142112', '142211', '241211', '221114', '413111', '241112', '134111',
  '111242', '121142', '121241', '114212', '124112', '124211', '411212', '421112', '421211', '212141',
  '214121', '412121', '111143', '111341', '131141', '114113', '114311', '411113', '411311', '113141',
  '114131', '311141', '411131', '211412', '211214', '211232', '2331112'
];

const START_CODE_B = 104;
const STOP_CODE = 106;

export function generateBarcodeSVG(text, { width = 2, height = 50, showText = true } = {}) {
  if (!text) return '';
  const cleanText = String(text).toUpperCase();
  
  // Calculate checksum
  let checksum = START_CODE_B;
  const codes = [START_CODE_B];

  for (let i = 0; i < cleanText.length; i++) {
    const charCode = cleanText.charCodeAt(i) - 32;
    if (charCode >= 0 && charCode <= 95) {
      codes.push(charCode);
      checksum += charCode * (i + 1);
    }
  }

  codes.push(checksum % 103);
  codes.push(STOP_CODE);

  let patternStr = '';
  codes.forEach(code => {
    patternStr += CODE128_PATTERNS[code] || '111111';
  });

  let totalModules = 0;
  for (let i = 0; i < patternStr.length; i++) {
    totalModules += parseInt(patternStr[i], 10);
  }

  const svgWidth = totalModules * width + 20; // 10px quiet zone on each side
  const svgHeight = height + (showText ? 22 : 8);

  let currentX = 10;
  let rects = '';
  let isBar = true;

  for (let i = 0; i < patternStr.length; i++) {
    const barWidth = parseInt(patternStr[i], 10) * width;
    if (isBar) {
      rects += `<rect x="${currentX}" y="4" width="${barWidth}" height="${height}" fill="currentColor" />`;
    }
    currentX += barWidth;
    isBar = !isBar;
  }

  const textElement = showText
    ? `<text x="${svgWidth / 2}" y="${height + 18}" font-family="monospace" font-size="12" font-weight="600" text-anchor="middle" fill="currentColor">${cleanText}</text>`
    : '';

  return {
    svgWidth,
    svgHeight,
    svgContent: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${svgWidth} ${svgHeight}" width="${svgWidth}" height="${svgHeight}">${rects}${textElement}</svg>`
  };
}
