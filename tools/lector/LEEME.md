# El lector de partituras en PDF

`musica/solfeo/lector-N.bin` es este envoltorio de [copyist](https://github.com/fermata-music/copyist) compilado a WebAssembly y comprimido con gzip. Recibe los bytes de un PDF dibujado por un programa de música y devuelve MusicXML. Los escaneos y las fotos los rechaza.

Para volver a hacerlo (unos dos minutos, con Rust instalado):

```
git clone https://github.com/fermata-music/copyist tools/copyist      # no se sube: está solo mientras se compila
git -C tools/copyist checkout 8bac1eed9af40f34ad83620416a8b6e4ab33a801
cd tools/lector
rustup target add wasm32-unknown-unknown
cargo build --release --target wasm32-unknown-unknown
gzip -9 -c target/wasm32-unknown-unknown/release/lector.wasm > ../../musica/solfeo/lector-2.bin
rm -rf target Cargo.lock ../copyist
```

El archivo nuevo tiene que llevar otro número (y ese número, en `js/solfeo/obrero.js`): los móviles guardan los de `/musica/` y no vuelven a pedirlos.

`sonidos.py` hace `coro-N.bin` y `piano-N.bin` a partir de los MP3 sueltos de FluidR3 GM. Licencias: `musica/solfeo/LICENCIAS.txt`.
