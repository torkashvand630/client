export function sleep(ms: number) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

export const DecompressBlob = async (blob2:any): Promise<string> => {
  const blob = new Blob([blob2]);
  console.log(blob)
  const ds = new DecompressionStream("gzip");
  const decompressedStream = blob.stream().pipeThrough(ds);
  const bb = await new Response(decompressedStream).blob();
  return bb.text()
 //  bb.text().then(blob => {
 //   console.log(blob);
 //   return blob;
 // }).catch(a=>{
 //   console.log(a)
 //   return ""
 // })

};
// export function   toBase64Browser(bytes) {
//   let s = ''
//   for (let i = 0; i < bytes.byteLength; i++) {
//     s += string.fromCharCode(bytes[i])
//   }
//   // eslint-disable-next-line no-undef
//   return btoa(s)
// }
export function base64ToArrayBuffer(base64: string): Uint8Array {
  const binaryString = atob(base64);
  const bytes = new Uint8Array(binaryString.length);
  for (let i = 0; i < binaryString.length; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes;
}
export function uint8ArrayToBase64(array: Uint8Array): Promise<string> {
  return new Promise<string>(resolve => {
    // Create a blob from the Uint8Array
    // @ts-ignore
    const blob = new Blob([array]);

    const reader = new FileReader();
    reader.onload = function () {
      const dataUrl = reader.result as string | null;
      if (!dataUrl) {
        resolve('');
        return;
      }
      // The result includes the `data:` URL prefix and the MIME type. We only want the Base64 data
      const base64 = dataUrl.split(',')[1];
       console.warn(base64)
      resolve(base64);
    };

    reader.readAsDataURL(blob);
  });
}
