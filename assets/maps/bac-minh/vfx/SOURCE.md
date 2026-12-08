These transparent sprite atlases were rendered from [PixelFX](https://github.com/patch-gg/pixelfx/tree/5294518ce7c72e48b6100a744596e0acf57f2826/src/fx/water), using the MIT license in this directory. PixelFX credits Patch and Hugo Duprez.

Render `water/wave-crash water/geyser water/splash water/whirlpool` using PixelFX's `node tools/render.mjs` command with the options below.

```
--sheet --no-actor --fps 24 --opts '{"palette":["#061d38","#0b3e6a","#11628f","#168bb9","#39b9dc","#76e4f5","#b5f8ff","#f5ffff"]}'
```

For Wave Crash, remove the `sea(p, fade)` call in `drawBack`. The game paints its own water surface and wake.

The game atlases retain every second frame, starting at frame 28 for Geyser and frame 0 for the other effects. The last retained frames are 76 for Wave Crash, 114 for Geyser, 60 for Splash and 70 for Whirlpool. The frames are packed left to right in eight columns at their original dimensions with lossless WebP compression.
