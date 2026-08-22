export function getPinSpaceFactor(s1: number, s2: number): number {
  if ((s1 > 2 * s2) || s2 > 2 * s1 ) return 2/3
  else return 3/4
}

export function calculatePinSpace(count: number , w: number , h: number) {
  return {w : w, h : h};
  /*let f = getPinSpaceFactor(w , h)
  if(count < 2 ) return {w : w, h : h};
  if (h > w) {
    h = h * f

  } else {
    w = w * f

  }

  h = Math.floor(h);
  w = Math.floor(w);
  return {w : w, h : h};*/

}

export  function calculateUnPinSpace(count: number , w: number , h: number) {
  h = Math.floor(h);
  w = Math.floor(w);
  return {w : w, h : h};
 /* let f = getPinSpaceFactor(w , h)
  // if(count < 2 ) return {w : w, h : h};
  if (h > w) {
    h = h - (h * f)
    // if (h > 2.0 * w) h = (h / 3) * 2;
    // else h = (h / 4) * 3;
  } else {
    w = w - ( w * f )
    // if (w > 2.0 * h) w = (w / 3) * 2;
    // else w = (w / 4) * 3;
  }

  h = Math.floor(h);
  w = Math.floor(w);
  return {w : w, h : h};*/

}

export function calculateColumeCount(n: number, h: number, w: number) {
  // var i
  h = Math.floor(h);
  // wh = Math.floor(w)
  // const min = 10000;
  //let hh = 1
  let max = 0;
  let size = 0;
  let maxHeight = 0;
  let maxWidth = 0;
  let maxHeight_5 = 0;
  let maxWidth_5 = 0;
  let maxHeight_6 = 0;
  let maxWidth_6 = 0;
  let maxHeight_7 = 0;
  let maxWidth_7 = 0;
  let bestRow = 1;
  for (let i = 1; i <= n; i++) {
    const row = Math.ceil(n / i);
    const h1 = Math.floor(w / i);
    const w1 = Math.floor(h / row);
    // var s=Math.max(h1,w1)-Math.min(h1,w1)
    const min = Math.min(h1, w1);
    if (min > max) {
      //  min=s
      bestRow = row;
      // hh = i
      max = min;
      size = Math.min(h1, w1);

      maxHeight = w1;
      maxWidth = h1;
      if (maxHeight > 1.3 * maxWidth) maxHeight = 1.3 * maxWidth;
      if (maxWidth > 1.3 * maxHeight) maxWidth = 1.3 * maxHeight;

      maxHeight_5 = w1;
      maxWidth_5 = h1;
      if (maxHeight_5 > 1.5 * maxWidth) maxHeight_5 = 1.5 * maxWidth;
      if (maxWidth_5 > 1.5 * maxHeight) maxWidth_5 = 1.5 * maxHeight;

      maxHeight_6 = w1;
      maxWidth_6 = h1;
      if (maxHeight_6 > 1.6 * maxWidth) maxHeight_6 = 1.6 * maxWidth;
      if (maxWidth_6 > 1.6 * maxHeight) maxWidth_6 = 1.6 * maxHeight;

      maxHeight_7 = w1;
      maxWidth_7 = h1;
      if (maxHeight_7 > 1.7 * maxWidth) maxHeight_7 = 1.7 * maxWidth;
      if (maxWidth_7 > 1.7 * maxHeight) maxWidth_7 = 1.7 * maxHeight;

      maxHeight = Math.max(maxHeight_7, maxHeight_6, maxHeight_5, maxHeight);
      maxWidth = Math.max(maxWidth_7, maxWidth_6, maxWidth_5, maxWidth);
    }
  }

  const result = { size, maxHeight, maxWidth, bestRow };

  return result;
}

export function FormatString(str: string, ...val: string[]) {
  for (let index = 0; index < val.length; index++) {
    str = str.replace(`{${index}}`, val[index]);
  }
  return str;
}
export function GetPeerLimitByScreenSize(width: number, height: number , count : number): number {
 if(count <= 3) return count;
  const  minPeerSize = 130
  let a= width * height
  let res = a / (minPeerSize * minPeerSize)
  res = Math.round(res);
  res = Math.min(res, count )
  return Math.max(res , 3)
}
