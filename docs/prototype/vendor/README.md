# Birthday Workshop browser dependencies

These packages are served with the TripBox app and loaded as needed. The HEIC decoder loads only for HEIC or HEIF inputs. The metadata parser loads when birthday photos are added. The face-matching runtime and model weights load when the user starts a search.

- [@vladmandic/face-api 1.7.15](https://github.com/vladmandic/face-api) (MIT). The npm release supplies the browser ESM build and its Tiny Face Detector, tiny 68-point landmark model, and face descriptor weights. The browser bundle includes TensorFlow.js (Apache-2.0). The license files are in `face-api-1.7.15/`.
- [exifr 7.1.3](https://github.com/MikeKovarik/exifr) (MIT). The npm release supplies the lite browser ESM build for reading JPEG and HEIC capture dates. The license is in `exifr-7.1.3/`.
- [heic-to 1.6.7](https://github.com/hoppergee/heic-to/tree/78345a3fcdb4a1d70d513fce2646aeff0127f7ba) (LGPL-3.0-or-later). TripBox loads the unmodified CSP-compatible browser build as a separate module. The [npm release archive](https://registry.npmjs.org/heic-to/-/heic-to-1.6.7.tgz) includes the wrapper source and build script. The bundled decoder uses [libheif 1.23.7](https://github.com/strukturag/libheif/tree/v1.23.7) and [libde265](https://github.com/strukturag/libde265/tree/v1.0.16). The license texts are in `heic-to-1.6.7/`. To replace the decoder in a local copy, serve your build at `heic-to-1.6.7/heic-to.min.js` with the same `heicTo` export.

The upstream npm archive integrity hashes checked when vendoring were

```text
@vladmandic/face-api@1.7.15 sha512-WDMmK3CfNLo8jylWqMoQgf4nIst3M0fzx1dnac96wv/dvMTN4DxC/Pq1DGtduDk1lktCamQ3MIDXFnvrdHTXDw==
exifr@7.1.3 sha512-g/aje2noHivrRSLbAUtBPWFbxKdKhgj/xr1vATDdUXPOFYJlQ62Ft0oy+72V6XLIpDJfHs6gXLbBLAolqOXYRw==
heic-to@1.6.7 sha512-GCPYNl86u6eZ7mr2aa+uQB+PrQOVKSBYfH8esovr8kh2c6EYQSDYIJ6uhXSmM2hPC8PdBVJ/Trn0jnfM9H9gvg==
```
