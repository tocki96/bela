#!/bin/bash
# Osvježi kopiju igre na staroj adresi (repozitorij za-ducan, mapa bela). Pokreni pri svakoj novoj verziji: ./stara-adresa.sh ../za-ducan/bela
# Bez toga se ne bi ažurirale aplikacije za Android do 2.8 ni ikone na početnom zaslonu koje su dodane prije selidbe. Ostale posjetitelje index.html odande šalje na novu adresu.
set -euo pipefail; cd "$(dirname "$0")"; K=${1:?gdje je mapa bela u repozitoriju za-ducan}; mkdir -p "$K/cards/hrv" "$K/fonts"
cp index.html {engine,solo,cards,inet,tekst,net,uci,game,sw}.js verzija.json manifest.webmanifest icon-192.png icon-512.png apple-touch-icon.png Bela.apk Bela.ipa Bela.mobileconfig "$K/"
cp fonts/* "$K/fonts/"; cp cards/*.webp cards/*.txt "$K/cards/"; cp cards/hrv/*.webp "$K/cards/hrv/"
echo "Kopija je verzija $(sed -E 's/.*"v": *"([0-9.]+)".*/\1/' "$K/verzija.json")"
