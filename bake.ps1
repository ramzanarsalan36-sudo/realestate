$ErrorActionPreference = "Stop"
Set-Location -LiteralPath $PSScriptRoot
node export-geometry.cjs
if($LASTEXITCODE -ne 0){throw "Geometry export failed"}
clang++ -std=c++17 -O3 -march=native bake.cpp -o bake.exe
if($LASTEXITCODE -ne 0){throw "Compiler failed"}
foreach($n in 3,4){
 .\bake.exe "room$n.bin" "light$n.rgb"
 if($LASTEXITCODE -ne 0){throw "Bake failed"}
}
node soften.cjs
if($LASTEXITCODE -ne 0){throw "Filtering failed"}
foreach($n in 3,4){
 ffmpeg -y -loglevel error -f rawvideo -pixel_format rgb24 -video_size 1792x1680 -i "smooth$n.rgb" -frames:v 1 -c:v libwebp -lossless 1 "light$n.webp"
 if($LASTEXITCODE -ne 0){throw "Encoding failed"}
}
