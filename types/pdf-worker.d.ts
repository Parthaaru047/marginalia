declare module 'pdfjs-dist/build/pdf.worker.min.mjs' {
  const workerSrc: string;
  export default workerSrc;
}

declare module '*?inline' {
  const content: string;
  export default content;
}
