# Birthday Workshop browser dependencies

Both packages are served with the TripBox app. The metadata parser loads when photos are added. The face-matching runtime and model weights load when the user starts a search.

- [@vladmandic/face-api 1.7.15](https://github.com/vladmandic/face-api) (MIT). The npm release supplies the browser ESM build and its Tiny Face Detector, tiny 68-point landmark model, and face descriptor weights. The browser bundle includes TensorFlow.js (Apache-2.0). The license files are in `face-api-1.7.15/`.
- [exifr 7.1.3](https://github.com/MikeKovarik/exifr) (MIT). The npm release supplies the lite browser ESM build for reading JPEG and HEIC capture dates. The license is in `exifr-7.1.3/`.

The upstream npm archive integrity hashes checked when vendoring were

```text
@vladmandic/face-api@1.7.15 sha512-WDMmK3CfNLo8jylWqMoQgf4nIst3M0fzx1dnac96wv/dvMTN4DxC/Pq1DGtduDk1lktCamQ3MIDXFnvrdHTXDw==
exifr@7.1.3 sha512-g/aje2noHivrRSLbAUtBPWFbxKdKhgj/xr1vATDdUXPOFYJlQ62Ft0oy+72V6XLIpDJfHs6gXLbBLAolqOXYRw==
```
